import { createHash } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { createCoachingExplanationEngine } from "./engine";
import {
  InMemoryExplanationBudgetLedger,
  InMemoryExplanationCache,
} from "./stores";
import {
  canonicalExplanationRequest,
  validProviderOutput,
} from "./test-fixtures";
import type { CoachingExplanationProvider } from "./types";

const subjectHash = createHash("sha256").update("owner").digest("hex");

function provider(
  generate: CoachingExplanationProvider["generate"] = async () => ({
    output: validProviderOutput("en"),
    usage: { inputTokens: 120, outputTokens: 80, costMicros: 2_000 },
  }),
): CoachingExplanationProvider {
  return { providerId: "test-provider", modelId: "test-model", generate };
}

function engine(
  overrides: {
    provider?: CoachingExplanationProvider | null;
    dailyBudget?: number;
    timeoutMs?: number;
  } = {},
) {
  return createCoachingExplanationEngine({
    ...(overrides.provider === null
      ? {}
      : { provider: overrides.provider ?? provider() }),
    cache: new InMemoryExplanationCache(),
    budgetLedger: new InMemoryExplanationBudgetLedger({
      maxCostPerRequestMicros: 5_000,
      maxSubjectDailyCostMicros: overrides.dailyBudget ?? 20_000,
      maxGlobalMonthlyCostMicros: 100_000,
    }),
    providerPolicyVersion: "provider-policy-v1",
    timeoutMs: overrides.timeoutMs ?? 100,
    maxOutputTokens: 500,
    reservedCostMicros: 5_000,
    maxActualCostMicros: 5_000,
    providerCacheTtlMs: 60_000,
    fallbackCacheTtlMs: 1_000,
    now: () => new Date("2026-07-16T12:00:00.000Z"),
  });
}

describe("coaching explanation engine", () => {
  it("returns a validated provider result and then serves the exact cache", async () => {
    const generate = vi.fn(provider().generate);
    const explain = engine({ provider: provider(generate) });
    const input = { subjectHash, request: canonicalExplanationRequest() };

    const first = await explain(input);
    const second = await explain(input);

    expect(first.mode).toBe("provider");
    expect(first.delivery).toBe("generated");
    expect(second.delivery).toBe("cache");
    expect(second.document).toEqual(first.document);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("collapses duplicate in-flight requests", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const generate = vi.fn(async () => {
      await gate;
      return {
        output: validProviderOutput("en"),
        usage: { inputTokens: 1, outputTokens: 1, costMicros: 1 },
      };
    });
    const explain = engine({ provider: provider(generate) });
    const input = { subjectHash, request: canonicalExplanationRequest() };
    const left = explain(input);
    const right = explain(input);
    release();

    expect(await left).toEqual(await right);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("falls back when no provider is configured or budget is denied", async () => {
    const unavailable = await engine({ provider: null })({
      subjectHash,
      request: canonicalExplanationRequest(),
    });
    const denied = await engine({ dailyBudget: 0 })({
      subjectHash,
      request: canonicalExplanationRequest(),
    });

    expect(unavailable).toMatchObject({
      mode: "fallback",
      fallbackReason: "provider_unavailable",
    });
    expect(denied).toMatchObject({
      mode: "fallback",
      fallbackReason: "cost_denied",
    });
    expect(unavailable.document.summary).not.toMatch(/\d/);
  });

  it("falls back on structurally invalid or over-budget output", async () => {
    const invalid = await engine({
      provider: provider(async () => ({
        output: { ...validProviderOutput("en"), extra: true },
        usage: { inputTokens: 1, outputTokens: 1, costMicros: 1 },
      })),
    })({ subjectHash, request: canonicalExplanationRequest() });
    const expensive = await engine({
      provider: provider(async () => ({
        output: validProviderOutput("en"),
        usage: { inputTokens: 1, outputTokens: 501, costMicros: 5_001 },
      })),
    })({ subjectHash, request: canonicalExplanationRequest() });

    expect(invalid.fallbackReason).toBe("invalid_response");
    expect(expensive.fallbackReason).toBe("cost_denied");
  });

  it("aborts timed-out generation and uses fallback", async () => {
    const result = await engine({
      timeoutMs: 5,
      provider: provider(
        async (_request, context) =>
          new Promise((_resolve, reject) => {
            context.signal.addEventListener("abort", () =>
              reject(new Error("aborted")),
            );
          }),
      ),
    })({ subjectHash, request: canonicalExplanationRequest() });

    expect(result.fallbackReason).toBe("provider_timeout");
  });

  it("rejects invalid engine limits and unhashed budget subjects", async () => {
    expect(() =>
      createCoachingExplanationEngine({
        provider: provider(),
        cache: new InMemoryExplanationCache(),
        budgetLedger: new InMemoryExplanationBudgetLedger({
          maxCostPerRequestMicros: 1,
          maxSubjectDailyCostMicros: 1,
          maxGlobalMonthlyCostMicros: 1,
        }),
        providerPolicyVersion: "v1",
        timeoutMs: 0,
        maxOutputTokens: 1,
        reservedCostMicros: 1,
        maxActualCostMicros: 1,
        providerCacheTtlMs: 1,
        fallbackCacheTtlMs: 1,
      }),
    ).toThrow(/limits/);
    await expect(
      engine()({
        subjectHash: "usr_notahash",
        request: canonicalExplanationRequest(),
      }),
    ).rejects.toThrow(/subjectHash/);
  });
});
