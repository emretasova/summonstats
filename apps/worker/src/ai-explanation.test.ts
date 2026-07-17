import { createHash } from "node:crypto";

import {
  InMemoryExplanationBudgetLedger,
  InMemoryExplanationCache,
  buildCanonicalExplanationRequest,
  createCoachingExplanationEngine,
} from "@summonstats/ai";
import { describe, expect, it, vi } from "vitest";

import { createAiExplanationProcessor } from "./ai-explanation";

const request = buildCanonicalExplanationRequest({
  reportId: "rpt_workerai000001",
  locale: "en",
  detail: "standard",
  tone: "supportive",
  findings: [
    {
      findingId: "fnd_workerai000001",
      category: "decision_consistency",
      severity: "neutral",
      confidence: 0.8,
      evidence: [
        {
          factId: "decision-rate",
          labelKey: "analysis.metric.decision_rate",
          value: 60,
          unit: "percent",
          reliability: "reliable",
        },
      ],
      limitations: ["This finding is descriptive."],
    },
  ],
});
const subjectHash = createHash("sha256").update("worker-owner").digest("hex");

function explain() {
  return createCoachingExplanationEngine({
    cache: new InMemoryExplanationCache(),
    budgetLedger: new InMemoryExplanationBudgetLedger({
      maxCostPerRequestMicros: 1,
      maxSubjectDailyCostMicros: 1,
      maxGlobalMonthlyCostMicros: 1,
    }),
    providerPolicyVersion: "disabled-v1",
    timeoutMs: 50,
    maxOutputTokens: 100,
    reservedCostMicros: 1,
    maxActualCostMicros: 1,
    providerCacheTtlMs: 1_000,
    fallbackCacheTtlMs: 1_000,
  });
}

describe("AI explanation worker", () => {
  it("claims and persists a deterministic fallback without identity data", async () => {
    const completeExplanation = vi.fn(async () => undefined);
    const repository = {
      claimExplanation: vi.fn(async () => ({
        explanationId: "aix_workerai000001",
        leaseToken: "x".repeat(43),
        subjectHash,
        request,
      })),
      completeExplanation,
      failExplanation: vi.fn(async () => "failed" as const),
    };
    const processor = createAiExplanationProcessor(repository, explain());
    const result = await processor({ explanationId: "aix_workerai000001" });

    expect(result).toMatchObject({ state: "completed", mode: "fallback" });
    expect(JSON.stringify(completeExplanation.mock.calls)).not.toMatch(
      /email|puuid|gameName|tagLine/i,
    );
  });

  it("skips unclaimable work and durably reduces unexpected failures", async () => {
    const skippedRepository = {
      claimExplanation: vi.fn(async () => null),
      completeExplanation: vi.fn(async () => undefined),
      failExplanation: vi.fn(async () => "failed" as const),
    };
    await expect(
      createAiExplanationProcessor(
        skippedRepository,
        explain(),
      )({
        explanationId: "aix_workerai000001",
      }),
    ).resolves.toEqual({ state: "skipped" });

    const failExplanation = vi.fn(async () => "queued" as const);
    const failingRepository = {
      claimExplanation: vi.fn(async () => ({
        explanationId: "aix_workerai000001",
        leaseToken: "x".repeat(43),
        subjectHash,
        request,
      })),
      completeExplanation: vi.fn(async () => undefined),
      failExplanation,
    };
    const result = await createAiExplanationProcessor(
      failingRepository,
      async () => {
        throw new Error("provider secret never leaves the boundary");
      },
    )({ explanationId: "aix_workerai000001" });
    expect(result).toEqual({ state: "retry_queued" });
    expect(failExplanation).toHaveBeenCalledWith(
      "aix_workerai000001",
      expect.any(String),
      "generation_failed",
      expect.any(Date),
      30_000,
    );
  });
});
