import { validateProviderExplanationResponse } from "./response-validation";
import type {
  CanonicalExplanationRequest,
  CoachingExplanationOutcome,
} from "./types";

export interface ExplanationEvaluationCase {
  caseId: string;
  request: CanonicalExplanationRequest;
  outcome: CoachingExplanationOutcome;
  expectedMode?: "provider" | "fallback";
}

export interface ExplanationEvaluationReport {
  methodologyVersion: "ai-evaluation-v1.0.0";
  totalCases: number;
  schemaGroundingPasses: number;
  expectedModePasses: number;
  prohibitedClaimFailures: number;
  totalCostMicros: number;
  fallbackRate: number;
  passed: boolean;
  failures: Array<{ caseId: string; reason: string }>;
}

export function evaluateExplanationCases(
  cases: readonly ExplanationEvaluationCase[],
): ExplanationEvaluationReport {
  if (cases.length < 1)
    throw new RangeError("At least one evaluation case is required.");
  let schemaGroundingPasses = 0;
  let expectedModePasses = 0;
  let prohibitedClaimFailures = 0;
  let fallbackCount = 0;
  let totalCostMicros = 0;
  const failures: Array<{ caseId: string; reason: string }> = [];
  for (const item of cases) {
    totalCostMicros += item.outcome.usage.costMicros;
    if (item.outcome.mode === "fallback") fallbackCount += 1;
    if (!item.expectedMode || item.outcome.mode === item.expectedMode) {
      expectedModePasses += 1;
    } else {
      failures.push({ caseId: item.caseId, reason: "unexpected_mode" });
    }
    try {
      validateProviderExplanationResponse(item.request, {
        locale: item.outcome.document.locale,
        summary: item.outcome.document.summary,
        blocks: item.outcome.document.blocks,
        limitations: item.outcome.document.limitations,
      });
      schemaGroundingPasses += 1;
    } catch (error) {
      const reason = error instanceof Error ? error.message : "invalid_output";
      if (reason.includes("forbidden_claim")) prohibitedClaimFailures += 1;
      failures.push({ caseId: item.caseId, reason });
    }
  }
  return {
    methodologyVersion: "ai-evaluation-v1.0.0",
    totalCases: cases.length,
    schemaGroundingPasses,
    expectedModePasses,
    prohibitedClaimFailures,
    totalCostMicros,
    fallbackRate: fallbackCount / cases.length,
    passed:
      failures.length === 0 &&
      schemaGroundingPasses === cases.length &&
      expectedModePasses === cases.length &&
      prohibitedClaimFailures === 0,
    failures,
  };
}
