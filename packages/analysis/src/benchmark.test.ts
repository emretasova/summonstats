import { describe, expect, it } from "vitest";

import {
  BENCHMARK_METHOD_VERSION,
  benchmarkMetric,
  selectBenchmarkCohort,
  type BenchmarkCandidate,
} from "./benchmark";

function candidate(
  fallbackLevel: 0 | 1 | 2,
  effectiveSampleSize = 500,
  values = Array.from({ length: 500 }, (_, index) => index),
): BenchmarkCandidate {
  return {
    cohort: {
      championId: fallbackLevel === 2 ? undefined : 103,
      role: "MIDDLE",
      rankBands: fallbackLevel === 0 ? ["EMERALD"] : ["PLATINUM", "EMERALD"],
      patches: fallbackLevel === 0 ? ["26.14"] : ["26.13", "26.14"],
      durationBucket: "25-30",
      regionScope: "EUROPE",
    },
    fallbackLevel,
    values,
    effectiveSampleSize,
    benchmarkVersion: `benchmark-${fallbackLevel}`,
  };
}

describe("benchmark percentile v1", () => {
  it("selects the narrowest eligible cohort regardless of input order", () => {
    expect(
      selectBenchmarkCohort([candidate(2), candidate(0), candidate(1)])
        ?.fallbackLevel,
    ).toBe(0);
  });

  it("falls back only when narrower cohorts miss the effective-sample gate", () => {
    expect(
      selectBenchmarkCohort([
        candidate(0, 499),
        candidate(1, 700),
        candidate(2, 900),
      ])?.fallbackLevel,
    ).toBe(1);
  });

  it("suppresses a benchmark when no candidate reaches the minimum sample", () => {
    expect(benchmarkMetric("cs_per_minute", 7.2, [candidate(0, 499)])).toEqual({
      status: "suppressed",
      metricKey: "cs_per_minute",
      reason: "no_eligible_cohort",
      minimumEffectiveSample: 500,
      methodologyVersion: BENCHMARK_METHOD_VERSION,
    });
  });

  it("winsorizes comparison tails while retaining the raw observation", () => {
    const outcome = benchmarkMetric("gold_delta_10", 999, [candidate(0)]);
    expect(outcome.status).toBe("computed");
    if (outcome.status !== "computed") return;
    expect(outcome.rawValue).toBe(999);
    expect(outcome.winsorBounds).toEqual({ lower: 24.95, upper: 474.05 });
    expect(outcome.percentile).toBe(97.5);
    expect(outcome.confidence).toBe("medium");
  });

  it("inverts metrics whose lower values are better", () => {
    const highDeathRate = benchmarkMetric("death_share", 999, [candidate(0)]);
    const lowDeathRate = benchmarkMetric("death_share", -10, [candidate(0)]);
    expect(
      highDeathRate.status === "computed" && highDeathRate.percentile,
    ).toBe(2.5);
    expect(lowDeathRate.status === "computed" && lowDeathRate.percentile).toBe(
      97.5,
    );
  });

  it("is bounded and monotonic for higher-is-better observations", () => {
    let previous = -1;
    for (let observation = -100; observation <= 600; observation += 10) {
      const outcome = benchmarkMetric("cs_delta_10", observation, [
        candidate(0),
      ]);
      expect(outcome.status).toBe("computed");
      if (outcome.status !== "computed") continue;
      expect(outcome.percentile).toBeGreaterThanOrEqual(0);
      expect(outcome.percentile).toBeLessThanOrEqual(100);
      expect(outcome.percentile).toBeGreaterThanOrEqual(previous);
      previous = outcome.percentile;
    }
  });
});
