import { describe, expect, it } from "vitest";

import { BENCHMARK_METHOD_VERSION } from "./benchmark";
import {
  performanceMetricDefinitions,
  type PerformanceMetricKey,
} from "./metrics";
import {
  calculatePerformanceScore,
  PERFORMANCE_SCORE_METHOD_VERSION,
  type PerformanceMetricInput,
} from "./performance-score";

const generatedAt = "2026-07-16T08:00:00.000Z";

function metric(
  metricKey: PerformanceMetricKey,
  percentile: number,
  evidenceId: string,
  confidenceNumeric = 0.8,
): PerformanceMetricInput {
  return {
    status: "computed",
    metricKey,
    rawValue: percentile,
    percentile,
    sampleSize: 800,
    effectiveSampleSize: 800,
    cohort: {
      championId: 103,
      role: "MIDDLE",
      rankBands: ["EMERALD"],
      patches: ["26.14"],
      durationBucket: "25-30",
      regionScope: "EUROPE",
    },
    fallbackLevel: 0,
    confidence: confidenceNumeric >= 0.8 ? "high" : "medium",
    confidenceNumeric,
    winsorBounds: { lower: 0, upper: 100 },
    benchmarkVersion: "benchmark-v1",
    methodologyVersion: BENCHMARK_METHOD_VERSION,
    limitations: [],
    evidenceId,
  };
}

function fourCategoryMetrics(): PerformanceMetricInput[] {
  return [
    metric("cs_delta_10", 80, "ev-lane-1"),
    metric("gold_delta_10", 60, "ev-lane-2"),
    metric("cs_per_minute", 70, "ev-economy-1"),
    metric("gold_per_minute", 50, "ev-economy-2"),
    metric("kill_participation", 90, "ev-combat-1"),
    metric("damage_share", 70, "ev-combat-2"),
    metric("objective_participation", 60, "ev-map-1"),
    metric("turret_participation", 40, "ev-map-2"),
  ];
}

describe("private Performance Score v1", () => {
  it("produces the documented weighted golden score without a win bonus", () => {
    const outcome = calculatePerformanceScore(fourCategoryMetrics(), {
      generatedAt,
      sourceWindowMatches: 20,
    });
    expect(outcome.status).toBe("computed");
    if (outcome.status !== "computed") return;
    expect(outcome.score).toBe(66.88);
    expect(outcome.availableWeight).toBe(0.8);
    expect(outcome.confidenceNumeric).toBe(0.752);
    expect(outcome.methodologyVersion).toBe(PERFORMANCE_SCORE_METHOD_VERSION);
    expect(outcome.limitations).toContain(
      "Match result has no direct score component.",
    );
  });

  it("has no match-result metric in the approved registry", () => {
    expect(Object.hasOwn(performanceMetricDefinitions, "match_result")).toBe(
      false,
    );
    expect(Object.hasOwn(performanceMetricDefinitions, "win")).toBe(false);
  });

  it("suppresses scores with fewer than four eligible categories", () => {
    const outcome = calculatePerformanceScore(
      fourCategoryMetrics().filter(
        (entry) => entry.metricKey !== "turret_participation",
      ),
      { generatedAt, sourceWindowMatches: 20 },
    );
    expect(outcome.status).toBe("suppressed");
    expect(outcome.status === "suppressed" && outcome.reason).toBe(
      "insufficient_categories",
    );
  });

  it("suppresses four categories when their missing base weight exceeds 30%", () => {
    const metrics = fourCategoryMetrics().filter(
      (entry) =>
        entry.metricKey !== "cs_delta_10" &&
        entry.metricKey !== "gold_delta_10" &&
        entry.metricKey !== "kill_participation" &&
        entry.metricKey !== "damage_share",
    );
    metrics.push(
      metric("vision_score_per_minute", 70, "ev-vision-1"),
      metric("wards_placed_per_minute", 60, "ev-vision-2"),
      metric("low_value_death_rate", 70, "ev-decision-1"),
      metric("economy_variance", 60, "ev-decision-2"),
    );
    const outcome = calculatePerformanceScore(metrics, {
      generatedAt,
      sourceWindowMatches: 20,
    });
    expect(outcome.status === "suppressed" && outcome.reason).toBe(
      "excessive_missing_weight",
    );
  });

  it("rejects duplicate evidence rather than double counting it", () => {
    const metrics = fourCategoryMetrics();
    metrics[1] = metric("gold_delta_10", 60, "ev-lane-1");
    expect(() =>
      calculatePerformanceScore(metrics, {
        generatedAt,
        sourceWindowMatches: 20,
      }),
    ).toThrow(/evidenceId must be unique/);
  });

  it("stays bounded and equals uniform eligible percentiles", () => {
    const keys = Object.keys(
      performanceMetricDefinitions,
    ) as PerformanceMetricKey[];
    for (const value of [0, 25, 50, 75, 100]) {
      const metrics = keys.map((key, index) =>
        metric(key, value, `ev-${value}-${index}`),
      );
      const outcome = calculatePerformanceScore(metrics, {
        generatedAt,
        sourceWindowMatches: 50,
      });
      expect(outcome.status).toBe("computed");
      if (outcome.status === "computed") expect(outcome.score).toBe(value);
    }
  });
});
