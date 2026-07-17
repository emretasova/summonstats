import { getMetricDefinition, type PerformanceMetricKey } from "./metrics";

export const BENCHMARK_METHOD_VERSION = "benchmark-percentile-v1.0.0";
export const DEFAULT_MINIMUM_EFFECTIVE_SAMPLE = 500;

export type BenchmarkFallbackLevel = 0 | 1 | 2;
export type BenchmarkConfidence = "low" | "medium" | "high";

export interface BenchmarkCohort {
  championId?: number;
  role: "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
  rankBands: readonly string[];
  patches: readonly string[];
  durationBucket: string;
  regionScope: string;
}

export interface BenchmarkCandidate {
  cohort: BenchmarkCohort;
  fallbackLevel: BenchmarkFallbackLevel;
  values: readonly number[];
  effectiveSampleSize: number;
  benchmarkVersion: string;
}

export interface BenchmarkMetricResult {
  status: "computed";
  metricKey: PerformanceMetricKey;
  rawValue: number;
  percentile: number;
  sampleSize: number;
  effectiveSampleSize: number;
  cohort: BenchmarkCohort;
  fallbackLevel: BenchmarkFallbackLevel;
  confidence: BenchmarkConfidence;
  confidenceNumeric: number;
  winsorBounds: { lower: number; upper: number };
  benchmarkVersion: string;
  methodologyVersion: typeof BENCHMARK_METHOD_VERSION;
  limitations: readonly string[];
}

export interface SuppressedBenchmarkMetric {
  status: "suppressed";
  metricKey: PerformanceMetricKey;
  reason: "invalid_observation" | "no_eligible_cohort";
  minimumEffectiveSample: number;
  methodologyVersion: typeof BENCHMARK_METHOD_VERSION;
}

export type BenchmarkMetricOutcome =
  BenchmarkMetricResult | SuppressedBenchmarkMetric;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function quantile(
  sortedValues: readonly number[],
  probability: number,
): number {
  const position = (sortedValues.length - 1) * probability;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  const lower = sortedValues[lowerIndex]!;
  const upper = sortedValues[upperIndex]!;
  return lower + (upper - lower) * (position - lowerIndex);
}

function confidenceLevel(value: number): BenchmarkConfidence {
  if (value >= 0.8) return "high";
  if (value >= 0.6) return "medium";
  return "low";
}

function eligibleCandidate(
  candidate: BenchmarkCandidate,
  minimumEffectiveSample: number,
): boolean {
  return (
    candidate.values.length >= 2 &&
    candidate.values.every(Number.isFinite) &&
    Number.isFinite(candidate.effectiveSampleSize) &&
    candidate.effectiveSampleSize >= minimumEffectiveSample &&
    candidate.benchmarkVersion.length > 0
  );
}

export function selectBenchmarkCohort(
  candidates: readonly BenchmarkCandidate[],
  minimumEffectiveSample = DEFAULT_MINIMUM_EFFECTIVE_SAMPLE,
): BenchmarkCandidate | undefined {
  if (!Number.isInteger(minimumEffectiveSample) || minimumEffectiveSample < 1) {
    throw new RangeError("minimumEffectiveSample must be a positive integer");
  }

  return candidates
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate }) =>
      eligibleCandidate(candidate, minimumEffectiveSample),
    )
    .sort(
      (left, right) =>
        left.candidate.fallbackLevel - right.candidate.fallbackLevel ||
        left.index - right.index,
    )[0]?.candidate;
}

export function benchmarkMetric(
  metricKey: PerformanceMetricKey,
  rawValue: number,
  candidates: readonly BenchmarkCandidate[],
  minimumEffectiveSample = DEFAULT_MINIMUM_EFFECTIVE_SAMPLE,
): BenchmarkMetricOutcome {
  if (!Number.isFinite(rawValue)) {
    return {
      status: "suppressed",
      metricKey,
      reason: "invalid_observation",
      minimumEffectiveSample,
      methodologyVersion: BENCHMARK_METHOD_VERSION,
    };
  }

  const selected = selectBenchmarkCohort(candidates, minimumEffectiveSample);
  if (!selected) {
    return {
      status: "suppressed",
      metricKey,
      reason: "no_eligible_cohort",
      minimumEffectiveSample,
      methodologyVersion: BENCHMARK_METHOD_VERSION,
    };
  }

  const sorted = [...selected.values].sort((left, right) => left - right);
  const lower = quantile(sorted, 0.05);
  const upper = quantile(sorted, 0.95);
  const winsorized = sorted.map((value) => clamp(value, lower, upper));
  const observation = clamp(rawValue, lower, upper);
  const below = winsorized.filter((value) => value < observation).length;
  const equal = winsorized.filter((value) => value === observation).length;
  let percentile = (100 * (below + equal / 2)) / winsorized.length;
  const definition = getMetricDefinition(metricKey);

  if (definition.direction === "lower_is_better") {
    percentile = 100 - percentile;
  }

  const sampleAdequacy = clamp(
    selected.effectiveSampleSize / (minimumEffectiveSample * 4),
    0,
    1,
  );
  const fallbackPenalty = [1, 0.85, 0.7][selected.fallbackLevel]!;
  const confidenceNumeric = round(
    (0.6 + 0.4 * sampleAdequacy) * fallbackPenalty,
  );
  const limitations = [
    "Observational benchmark; it does not establish causality.",
    "Values are winsorized only for comparison; the raw observation is retained.",
  ];

  if (selected.fallbackLevel > 0) {
    limitations.push(
      `Fallback cohort level ${selected.fallbackLevel} was required.`,
    );
  }

  return {
    status: "computed",
    metricKey,
    rawValue,
    percentile: round(clamp(percentile, 0, 100), 2),
    sampleSize: selected.values.length,
    effectiveSampleSize: selected.effectiveSampleSize,
    cohort: selected.cohort,
    fallbackLevel: selected.fallbackLevel,
    confidence: confidenceLevel(confidenceNumeric),
    confidenceNumeric,
    winsorBounds: { lower: round(lower), upper: round(upper) },
    benchmarkVersion: selected.benchmarkVersion,
    methodologyVersion: BENCHMARK_METHOD_VERSION,
    limitations,
  };
}
