import { createHash } from "node:crypto";

import {
  InMemoryExplanationBudgetLedger,
  InMemoryExplanationCache,
  buildCanonicalExplanationRequest,
} from "@summonstats/ai";
import { describe, expect, it, vi } from "vitest";

import {
  createAiExplanationRuntime,
  readAiExplanationRuntimeConfig,
} from "./ai-runtime";

const subjectHash = createHash("sha256").update("runtime-owner").digest("hex");
const request = buildCanonicalExplanationRequest({
  reportId: "rpt_airuntime000001",
  locale: "en",
  detail: "concise",
  tone: "direct",
  findings: [
    {
      findingId: "fnd_airuntime000001",
      category: "combat_impact",
      severity: "positive",
      confidence: 0.8,
      evidence: [
        {
          factId: "combat-rate",
          labelKey: "analysis.metric.combat_rate",
          value: 70,
          unit: "percent",
          reliability: "reliable",
        },
      ],
      limitations: ["This finding is descriptive."],
    },
  ],
});

function dependencies() {
  return {
    repository: {
      claimExplanation: vi.fn(async () => ({
        explanationId: "aix_airuntime000001",
        leaseToken: "x".repeat(43),
        subjectHash,
        request,
      })),
      completeExplanation: vi.fn(async () => undefined),
      failExplanation: vi.fn(async () => "failed" as const),
    },
    cache: new InMemoryExplanationCache(),
    budgetLedger: new InMemoryExplanationBudgetLedger({
      maxCostPerRequestMicros: 50_000,
      maxSubjectDailyCostMicros: 100_000,
      maxGlobalMonthlyCostMicros: 1_000_000,
    }),
    now: () => new Date("2026-07-16T12:00:00.000Z"),
  };
}

describe("AI explanation worker runtime", () => {
  it("defaults to a complete kill switch", () => {
    expect(readAiExplanationRuntimeConfig({})).toEqual({ mode: "disabled" });
    expect(createAiExplanationRuntime({ mode: "disabled" })).toBeNull();
  });

  it("requires explicit locales, rollout, policy and durable adapters", () => {
    expect(() =>
      readAiExplanationRuntimeConfig({ AI_EXPLANATION_MODE: "deterministic" }),
    ).toThrow(/AI_EXPLANATION_LOCALES/);
    const config = readAiExplanationRuntimeConfig({
      AI_EXPLANATION_MODE: "deterministic",
      AI_EXPLANATION_LOCALES: "en,tr",
      AI_EXPLANATION_ROLLOUT_PERCENT: "100",
      AI_PROVIDER_POLICY_VERSION: "policy-v1",
    });
    expect(() => createAiExplanationRuntime(config)).toThrow(/explicit cache/);
  });

  it("keeps HTTP mode closed without acknowledged provider privacy controls", () => {
    expect(() =>
      readAiExplanationRuntimeConfig({
        AI_EXPLANATION_MODE: "http",
        AI_EXPLANATION_LOCALES: "en",
        AI_EXPLANATION_ROLLOUT_PERCENT: "10",
        AI_PROVIDER_POLICY_VERSION: "policy-v1",
        AI_PROVIDER_DATA_CONTROLS_ACKNOWLEDGED: "false",
      }),
    ).toThrow(/no-training\/retention/);
  });

  it("runs the deterministic mode through the same validated worker path", async () => {
    const config = readAiExplanationRuntimeConfig({
      AI_EXPLANATION_MODE: "deterministic",
      AI_EXPLANATION_LOCALES: "en",
      AI_EXPLANATION_ROLLOUT_PERCENT: "100",
      AI_PROVIDER_POLICY_VERSION: "policy-v1",
    });
    const runtimeDependencies = dependencies();
    const processor = createAiExplanationRuntime(config, runtimeDependencies);
    await expect(
      processor!({ explanationId: "aix_airuntime000001" }),
    ).resolves.toMatchObject({ state: "completed", mode: "fallback" });
    expect(
      runtimeDependencies.repository.completeExplanation,
    ).toHaveBeenCalledOnce();
  });
});
