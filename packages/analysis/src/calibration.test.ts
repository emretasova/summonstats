import { describe, expect, it } from "vitest";

import {
  runCalibrationReport,
  type CalibrationObservation,
  type CalibrationScoreRecord,
} from "./calibration";

function observations(count = 500): CalibrationObservation[] {
  return Array.from({ length: count }, (_, index) => ({
    observationId: `obs-${index}`,
    metricKey: "cs_per_minute",
    rawValue: index,
    percentile: ((index + 0.5) / count) * 100,
    direction: "higher_is_better",
    fallbackLevel: index % 10 === 0 ? (1 as const) : (0 as const),
  }));
}

function scores(count = 100): CalibrationScoreRecord[] {
  return Array.from({ length: count }, (_, index) => [
    {
      subjectId: `subject-${index}`,
      split: "baseline" as const,
      state: "computed" as const,
      score: 55 + (index % 20),
    },
    {
      subjectId: `subject-${index}`,
      split: "holdout" as const,
      state: "computed" as const,
      score: 56 + (index % 20),
    },
  ]).flat();
}

describe("performance calibration report", () => {
  it("passes balanced, monotonic, stable production-sized evidence", () => {
    const report = runCalibrationReport(
      observations(),
      scores(),
      "2026-07-16T00:00:00.000Z",
    );

    expect(report.status).toBe("passed");
    expect(report.observationCount).toBe(500);
    expect(report.pairedScoreCount).toBe(100);
    expect(report.gates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "monotonicity", passed: true }),
        expect.objectContaining({ name: "temporal_stability", passed: true }),
      ]),
    );
  });

  it("fails closed on thin, distorted, unstable evidence", () => {
    const distorted = observations(40).map((item, index) => ({
      ...item,
      percentile: index % 2 === 0 ? 99 : 1,
      fallbackLevel: 2 as const,
    }));
    const unstable: CalibrationScoreRecord[] = scores(5).map((item) => ({
      ...item,
      score: item.split === "baseline" ? 10 : 95,
    }));
    unstable.push({
      subjectId: "suppressed",
      split: "baseline",
      state: "suppressed",
    });

    const report = runCalibrationReport(
      distorted,
      unstable,
      "2026-07-16T00:00:00.000Z",
    );

    expect(report.status).toBe("failed");
    expect(
      report.gates.filter((item) => !item.passed).map((item) => item.name),
    ).toEqual(
      expect.arrayContaining([
        "observation_coverage",
        "percentile_distribution",
        "fallback_rate",
        "temporal_stability",
      ]),
    );
  });

  it("rejects duplicate or invalid observations", () => {
    const duplicated = observations(2).map((item) => ({
      ...item,
      observationId: "duplicate",
    }));
    expect(() =>
      runCalibrationReport(duplicated, [], "2026-07-16T00:00:00.000Z"),
    ).toThrow(/unique/);
  });
});
