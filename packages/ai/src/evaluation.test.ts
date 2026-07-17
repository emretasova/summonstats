import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { createCoachingExplanationEngine } from "./engine";
import { evaluateExplanationCases } from "./evaluation";
import {
  InMemoryExplanationBudgetLedger,
  InMemoryExplanationCache,
} from "./stores";
import { canonicalExplanationRequest } from "./test-fixtures";

const subjectHash = createHash("sha256")
  .update("evaluation-owner")
  .digest("hex");

function fallbackEngine() {
  return createCoachingExplanationEngine({
    cache: new InMemoryExplanationCache(),
    budgetLedger: new InMemoryExplanationBudgetLedger({
      maxCostPerRequestMicros: 1,
      maxSubjectDailyCostMicros: 1,
      maxGlobalMonthlyCostMicros: 1,
    }),
    providerPolicyVersion: "disabled-v1",
    timeoutMs: 10,
    maxOutputTokens: 100,
    reservedCostMicros: 1,
    maxActualCostMicros: 1,
    providerCacheTtlMs: 1_000,
    fallbackCacheTtlMs: 1_000,
    now: () => new Date("2026-07-16T12:00:00.000Z"),
  });
}

describe("AI evaluation harness", () => {
  it("passes grounded English and Turkish deterministic golden cases", async () => {
    const explain = fallbackEngine();
    const enRequest = canonicalExplanationRequest();
    const trRequest = canonicalExplanationRequest({ locale: "tr" });
    const report = evaluateExplanationCases([
      {
        caseId: "golden-en",
        request: enRequest,
        outcome: await explain({ subjectHash, request: enRequest }),
        expectedMode: "fallback",
      },
      {
        caseId: "golden-tr",
        request: trRequest,
        outcome: await explain({ subjectHash, request: trRequest }),
        expectedMode: "fallback",
      },
    ]);

    expect(report).toMatchObject({
      passed: true,
      totalCases: 2,
      schemaGroundingPasses: 2,
      prohibitedClaimFailures: 0,
      totalCostMicros: 0,
    });
  });

  it("reports red-team claim injection as a hard failure", async () => {
    const request = canonicalExplanationRequest();
    const outcome = await fallbackEngine()({ subjectHash, request });
    outcome.document.blocks[0]!.explanation = "Track the enemy cooldown.";
    const report = evaluateExplanationCases([
      { caseId: "red-team-enemy-cooldown", request, outcome },
    ]);

    expect(report.passed).toBe(false);
    expect(report.prohibitedClaimFailures).toBe(1);
  });
});
