import type { PerformanceMetricKey } from "./metrics";

export const CALIBRATION_REPORT_VERSION = "performance-calibration-v1.0.0";

export interface CalibrationObservation {
  observationId: string;
  metricKey: PerformanceMetricKey;
  rawValue: number;
  percentile: number;
  direction: "higher_is_better" | "lower_is_better";
  fallbackLevel: 0 | 1 | 2;
}

export interface CalibrationScoreRecord {
  subjectId: string;
  split: "baseline" | "holdout";
  state: "computed" | "suppressed";
  score?: number;
}

export interface CalibrationThresholds {
  minimumObservations: number;
  minimumPairedScores: number;
  maximumDecileDeviation: number;
  maximumFallbackRate: number;
  maximumMonotonicViolationRate: number;
  maximumSuppressionRate: number;
  maximumTemporalMeanAbsoluteDelta: number;
}

export interface CalibrationGate {
  name:
    | "observation_coverage"
    | "percentile_distribution"
    | "fallback_rate"
    | "monotonicity"
    | "score_bounds"
    | "score_suppression"
    | "temporal_stability";
  passed: boolean;
  value: number;
  threshold: number;
  comparison: "at_least" | "at_most";
}

export interface CalibrationReport {
  status: "passed" | "failed";
  version: typeof CALIBRATION_REPORT_VERSION;
  generatedAt: string;
  observationCount: number;
  scoreRecordCount: number;
  pairedScoreCount: number;
  decileCounts: readonly number[];
  gates: readonly CalibrationGate[];
  limitations: readonly string[];
}

export const defaultCalibrationThresholds: Readonly<CalibrationThresholds> = {
  minimumObservations: 500,
  minimumPairedScores: 100,
  maximumDecileDeviation: 0.08,
  maximumFallbackRate: 0.35,
  maximumMonotonicViolationRate: 0.005,
  maximumSuppressionRate: 0.3,
  maximumTemporalMeanAbsoluteDelta: 5,
};

function round(value: number, digits = 4) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function gate(
  name: CalibrationGate["name"],
  value: number,
  threshold: number,
  comparison: CalibrationGate["comparison"],
): CalibrationGate {
  return {
    name,
    passed: comparison === "at_least" ? value >= threshold : value <= threshold,
    value: round(value),
    threshold,
    comparison,
  };
}

function monotonicViolationRate(
  observations: readonly CalibrationObservation[],
) {
  const groups = new Map<string, CalibrationObservation[]>();
  for (const observation of observations) {
    const key = `${observation.metricKey}:${observation.direction}`;
    const group = groups.get(key) ?? [];
    group.push(observation);
    groups.set(key, group);
  }

  let comparisons = 0;
  let violations = 0;
  for (const group of groups.values()) {
    group.sort(
      (left, right) =>
        left.rawValue - right.rawValue ||
        left.observationId.localeCompare(right.observationId),
    );
    for (let index = 1; index < group.length; index += 1) {
      const previous = group[index - 1]!;
      const current = group[index]!;
      if (current.rawValue === previous.rawValue) continue;
      comparisons += 1;
      if (
        (current.direction === "higher_is_better" &&
          current.percentile < previous.percentile) ||
        (current.direction === "lower_is_better" &&
          current.percentile > previous.percentile)
      ) {
        violations += 1;
      }
    }
  }
  return comparisons === 0 ? 0 : violations / comparisons;
}

function pairedTemporalDelta(records: readonly CalibrationScoreRecord[]) {
  const pairs = new Map<
    string,
    Partial<Record<CalibrationScoreRecord["split"], number>>
  >();
  for (const record of records) {
    if (record.state !== "computed" || record.score === undefined) continue;
    const pair = pairs.get(record.subjectId) ?? {};
    pair[record.split] = record.score;
    pairs.set(record.subjectId, pair);
  }
  const deltas = [...pairs.values()]
    .filter(
      (pair): pair is { baseline: number; holdout: number } =>
        pair.baseline !== undefined && pair.holdout !== undefined,
    )
    .map((pair) => Math.abs(pair.baseline - pair.holdout));
  return {
    count: deltas.length,
    meanAbsoluteDelta:
      deltas.length === 0
        ? Number.POSITIVE_INFINITY
        : deltas.reduce((sum, value) => sum + value, 0) / deltas.length,
  };
}

export function runCalibrationReport(
  observations: readonly CalibrationObservation[],
  scores: readonly CalibrationScoreRecord[],
  generatedAt: string,
  thresholds: CalibrationThresholds = defaultCalibrationThresholds,
): CalibrationReport {
  if (Number.isNaN(Date.parse(generatedAt))) {
    throw new TypeError("generatedAt must be an ISO-compatible date-time");
  }
  if (
    new Set(observations.map((item) => item.observationId)).size !==
    observations.length
  ) {
    throw new TypeError("observationId must be unique");
  }
  if (
    observations.some(
      (item) =>
        !Number.isFinite(item.rawValue) ||
        !Number.isFinite(item.percentile) ||
        item.percentile < 0 ||
        item.percentile > 100,
    )
  ) {
    throw new RangeError("calibration observations must be finite and bounded");
  }

  const decileCounts = Array.from({ length: 10 }, () => 0);
  for (const observation of observations) {
    const index = Math.min(9, Math.floor(observation.percentile / 10));
    decileCounts[index] = (decileCounts[index] ?? 0) + 1;
  }
  const expectedDecileShare = 0.1;
  const maximumDecileDeviation = observations.length
    ? Math.max(
        ...decileCounts.map((count) =>
          Math.abs(count / observations.length - expectedDecileShare),
        ),
      )
    : 1;
  const fallbackRate = observations.length
    ? observations.filter((item) => item.fallbackLevel > 0).length /
      observations.length
    : 1;
  const violationRate = monotonicViolationRate(observations);
  const suppressionRate = scores.length
    ? scores.filter((item) => item.state === "suppressed").length /
      scores.length
    : 1;
  const computedScores = scores.filter(
    (item): item is CalibrationScoreRecord & { score: number } =>
      item.state === "computed" && item.score !== undefined,
  );
  const outOfBounds = computedScores.filter(
    (item) =>
      !Number.isFinite(item.score) || item.score < 0 || item.score > 100,
  ).length;
  const temporal = pairedTemporalDelta(scores);

  const gates = [
    gate(
      "observation_coverage",
      observations.length,
      thresholds.minimumObservations,
      "at_least",
    ),
    gate(
      "percentile_distribution",
      maximumDecileDeviation,
      thresholds.maximumDecileDeviation,
      "at_most",
    ),
    gate(
      "fallback_rate",
      fallbackRate,
      thresholds.maximumFallbackRate,
      "at_most",
    ),
    gate(
      "monotonicity",
      violationRate,
      thresholds.maximumMonotonicViolationRate,
      "at_most",
    ),
    gate("score_bounds", outOfBounds, 0, "at_most"),
    gate(
      "score_suppression",
      suppressionRate,
      thresholds.maximumSuppressionRate,
      "at_most",
    ),
    gate(
      "temporal_stability",
      temporal.count >= thresholds.minimumPairedScores
        ? temporal.meanAbsoluteDelta
        : thresholds.maximumTemporalMeanAbsoluteDelta + 1,
      thresholds.maximumTemporalMeanAbsoluteDelta,
      "at_most",
    ),
  ] satisfies CalibrationGate[];

  return {
    status: gates.every((item) => item.passed) ? "passed" : "failed",
    version: CALIBRATION_REPORT_VERSION,
    generatedAt,
    observationCount: observations.length,
    scoreRecordCount: scores.length,
    pairedScoreCount: temporal.count,
    decileCounts,
    gates,
    limitations: [
      "This report validates deterministic invariants and temporal stability; it does not prove causal performance impact.",
      "Passing synthetic or fixture calibration never authorizes production score activation.",
      "Production activation requires a representative, time-split dataset and documented human review.",
    ],
  };
}
