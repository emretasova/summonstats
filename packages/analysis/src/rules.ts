import type { PerformanceMetricInput } from "./performance-score";
import { getMetricDefinition, type PerformanceCategory } from "./metrics";

export const DETERMINISTIC_METRIC_RULE_VERSION =
  "deterministic-metric-findings-v1.0.0";

export interface DeterministicMetricFinding {
  findingId: string;
  matchId: string;
  ruleId: string;
  ruleVersion: typeof DETERMINISTIC_METRIC_RULE_VERSION;
  category: PerformanceCategory;
  severity: "positive" | "attention";
  confidenceNumeric: number;
  occurredAt: string;
  suggestedActionKey?: string;
  evidenceId: string;
  metricKey: PerformanceMetricInput["metricKey"];
  rawValue: number;
  percentile: number;
  sampleSize: number;
  effectiveSampleSize: number;
  cohort: PerformanceMetricInput["cohort"];
  fallbackLevel: 0 | 1 | 2;
  benchmarkVersion: string;
  limitations: readonly string[];
}

export interface DeterministicMetricRuleOptions {
  matchId: string;
  occurredAt: string;
  minimumConfidence?: number;
  minimumEffectiveSample?: number;
  focusPercentile?: number;
  strengthPercentile?: number;
}

export function generateDeterministicMetricFindings(
  metrics: readonly PerformanceMetricInput[],
  options: DeterministicMetricRuleOptions,
): readonly DeterministicMetricFinding[] {
  if (!/^mat_[A-Za-z0-9_-]{8,64}$/.test(options.matchId)) {
    throw new TypeError("matchId must be an opaque match reference");
  }
  if (Number.isNaN(Date.parse(options.occurredAt))) {
    throw new TypeError("occurredAt must be an ISO-compatible date-time");
  }
  const minimumConfidence = options.minimumConfidence ?? 0.6;
  const minimumEffectiveSample = options.minimumEffectiveSample ?? 500;
  const focusPercentile = options.focusPercentile ?? 20;
  const strengthPercentile = options.strengthPercentile ?? 80;
  if (
    minimumConfidence < 0 ||
    minimumConfidence > 1 ||
    !Number.isInteger(minimumEffectiveSample) ||
    minimumEffectiveSample < 500 ||
    focusPercentile < 0 ||
    strengthPercentile > 100 ||
    focusPercentile >= strengthPercentile
  ) {
    throw new RangeError("deterministic metric rule thresholds are invalid");
  }
  const evidenceIds = new Set<string>();
  const findings: DeterministicMetricFinding[] = [];
  for (const metric of metrics) {
    if (evidenceIds.has(metric.evidenceId)) {
      throw new TypeError("evidenceId must be unique within a rule evaluation");
    }
    evidenceIds.add(metric.evidenceId);
    if (
      metric.confidenceNumeric < minimumConfidence ||
      metric.effectiveSampleSize < minimumEffectiveSample ||
      (metric.percentile > focusPercentile &&
        metric.percentile < strengthPercentile)
    ) {
      continue;
    }
    const kind = metric.percentile <= focusPercentile ? "focus" : "strength";
    const severity = kind === "focus" ? "attention" : "positive";
    const ruleId = `postgame.metric.${kind}.${metric.metricKey}`;
    findings.push({
      findingId: `${options.matchId}:${ruleId}`,
      matchId: options.matchId,
      ruleId,
      ruleVersion: DETERMINISTIC_METRIC_RULE_VERSION,
      category: getMetricDefinition(metric.metricKey).category,
      severity,
      confidenceNumeric: metric.confidenceNumeric,
      occurredAt: options.occurredAt,
      ...(kind === "focus"
        ? { suggestedActionKey: `analysis.action.${metric.metricKey}` }
        : {}),
      evidenceId: metric.evidenceId,
      metricKey: metric.metricKey,
      rawValue: metric.rawValue,
      percentile: metric.percentile,
      sampleSize: metric.sampleSize,
      effectiveSampleSize: metric.effectiveSampleSize,
      cohort: metric.cohort,
      fallbackLevel: metric.fallbackLevel,
      benchmarkVersion: metric.benchmarkVersion,
      limitations: [
        ...metric.limitations,
        "Threshold finding is descriptive and does not establish cause or intent.",
      ],
    });
  }
  return findings.sort(
    (left, right) =>
      left.ruleId.localeCompare(right.ruleId) ||
      left.evidenceId.localeCompare(right.evidenceId),
  );
}
