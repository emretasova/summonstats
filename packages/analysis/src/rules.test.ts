import { describe, expect, it } from "vitest";

import type { PerformanceMetricInput } from "./performance-score";
import {
  DETERMINISTIC_METRIC_RULE_VERSION,
  generateDeterministicMetricFindings,
} from "./rules";

function metric(
  percentile: number,
  overrides: Partial<PerformanceMetricInput> = {},
): PerformanceMetricInput {
  return {
    status: "computed",
    metricKey: "low_value_death_rate",
    evidenceId: "fact-rule-1",
    rawValue: 0.12,
    percentile,
    sampleSize: 800,
    effectiveSampleSize: 700,
    cohort: {
      role: "MIDDLE",
      rankBands: ["EMERALD"],
      patches: ["26.14"],
      durationBucket: "25-30",
      regionScope: "EUROPE",
    },
    fallbackLevel: 0,
    confidence: "high",
    confidenceNumeric: 0.85,
    winsorBounds: { lower: 0, upper: 1 },
    benchmarkVersion: "benchmark-v1",
    methodologyVersion: "benchmark-percentile-v1.0.0",
    limitations: ["Observational benchmark."],
    ...overrides,
  };
}

const context = {
  matchId: "mat_rulefixture_01",
  occurredAt: "2026-07-16T00:00:00.000Z",
};

describe("deterministic metric findings", () => {
  it("emits structured focus and strength findings at declared boundaries", () => {
    const findings = generateDeterministicMetricFindings(
      [
        metric(20),
        metric(80, {
          metricKey: "vision_score_per_minute",
          evidenceId: "fact-rule-2",
        }),
      ],
      context,
    );

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          severity: "attention",
          ruleVersion: DETERMINISTIC_METRIC_RULE_VERSION,
          suggestedActionKey: "analysis.action.low_value_death_rate",
        }),
        expect.objectContaining({
          severity: "positive",
          category: "vision_information",
        }),
      ]),
    );
    expect(JSON.stringify(findings)).not.toMatch(/"(?:won|rank|lp)"/i);
  });

  it("suppresses mid-band, low-confidence, and sub-500 evidence", () => {
    expect(
      generateDeterministicMetricFindings(
        [
          metric(50),
          metric(10, {
            evidenceId: "fact-rule-2",
            confidenceNumeric: 0.59,
          }),
          metric(90, {
            evidenceId: "fact-rule-3",
            effectiveSampleSize: 499,
          }),
        ],
        context,
      ),
    ).toEqual([]);
  });

  it("rejects duplicate evidence", () => {
    expect(() =>
      generateDeterministicMetricFindings([metric(10), metric(90)], context),
    ).toThrow(/unique/);
  });
});
