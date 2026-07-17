import type { PerformanceCategory } from "./metrics";
import type { FindingObservation, RepeatedPattern } from "./patterns";
import { aggregateRepeatedPatterns } from "./patterns";

export const TREND_METHOD_VERSION = "score-trend-v1.0.0";
export const GOAL_METHOD_VERSION = "improvement-goal-v1.0.0";
export const WEEKLY_SUMMARY_METHOD_VERSION = "weekly-summary-v1.0.0";

export interface PrivatePerformanceSnapshot {
  snapshotId: string;
  matchId: string;
  occurredAt: string;
  score: number;
  categoryScores: Partial<Record<PerformanceCategory, number>>;
}

export interface ScoreTrendComputed {
  status: "computed";
  direction: "improving" | "stable" | "declining";
  slopePerMatch: number;
  mean: number;
  first: number;
  last: number;
  sampleCount: number;
  methodologyVersion: typeof TREND_METHOD_VERSION;
}

export interface ScoreTrendInsufficient {
  status: "insufficient_data";
  sampleCount: number;
  minimumSamples: number;
  methodologyVersion: typeof TREND_METHOD_VERSION;
}

export type ScoreTrend = ScoreTrendComputed | ScoreTrendInsufficient;
export type TrendSelector = "overall" | PerformanceCategory;

export interface ImprovementGoalDefinition {
  goalId: string;
  category: PerformanceCategory;
  direction: "at_least" | "at_most";
  targetValue: number;
  windowMatches: 10 | 20 | 50;
  minimumSnapshots: number;
}

export interface ImprovementGoalEvaluation {
  goalId: string;
  state: "insufficient_data" | "active" | "achieved";
  currentValue?: number;
  targetValue: number;
  direction: ImprovementGoalDefinition["direction"];
  sampleCount: number;
  trend: ScoreTrend;
  methodologyVersion: typeof GOAL_METHOD_VERSION;
}

export interface WeeklySummary {
  status: "generated" | "no_data";
  periodStart: string;
  periodEnd: string;
  coveredMatches: number;
  topStrength?: RepeatedPattern;
  topFocus?: RepeatedPattern;
  overallTrend: ScoreTrend;
  patternCount: number;
  findingCount: number;
  methodologyVersion: typeof WEEKLY_SUMMARY_METHOD_VERSION;
  generatedAt: string;
  limitations: readonly string[];
}

export interface WeeklySummaryInput {
  periodStart: string;
  periodEnd: string;
  findings: readonly FindingObservation[];
  performanceSnapshots: readonly PrivatePerformanceSnapshot[];
  generatedAt: string;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function parseDateTime(value: string, name: string): number {
  const result = Date.parse(value);
  if (Number.isNaN(result)) {
    throw new TypeError(`${name} must be an ISO-compatible date-time`);
  }
  return result;
}

function selectedValue(
  snapshot: PrivatePerformanceSnapshot,
  selector: TrendSelector,
): number | undefined {
  return selector === "overall"
    ? snapshot.score
    : snapshot.categoryScores[selector];
}

export function calculateScoreTrend(
  snapshots: readonly PrivatePerformanceSnapshot[],
  selector: TrendSelector = "overall",
  minimumSamples = 4,
  stableSlopeThreshold = 0.25,
): ScoreTrend {
  if (!Number.isInteger(minimumSamples) || minimumSamples < 2) {
    throw new RangeError("minimumSamples must be an integer of at least 2");
  }
  if (!Number.isFinite(stableSlopeThreshold) || stableSlopeThreshold < 0) {
    throw new RangeError("stableSlopeThreshold must be non-negative");
  }

  const values = snapshots
    .map((snapshot) => ({
      snapshot,
      time: parseDateTime(snapshot.occurredAt, "snapshot.occurredAt"),
      value: selectedValue(snapshot, selector),
    }))
    .filter(
      (entry): entry is typeof entry & { value: number } =>
        entry.value !== undefined &&
        Number.isFinite(entry.value) &&
        entry.value >= 0 &&
        entry.value <= 100,
    )
    .sort(
      (left, right) =>
        left.time - right.time ||
        left.snapshot.snapshotId.localeCompare(right.snapshot.snapshotId),
    );

  if (values.length < minimumSamples) {
    return {
      status: "insufficient_data",
      sampleCount: values.length,
      minimumSamples,
      methodologyVersion: TREND_METHOD_VERSION,
    };
  }

  const xMean = (values.length - 1) / 2;
  const yMean =
    values.reduce((sum, entry) => sum + entry.value, 0) / values.length;
  let numerator = 0;
  let denominator = 0;
  values.forEach((entry, index) => {
    const xDelta = index - xMean;
    numerator += xDelta * (entry.value - yMean);
    denominator += xDelta ** 2;
  });
  const slope = numerator / denominator;

  return {
    status: "computed",
    direction:
      slope > stableSlopeThreshold
        ? "improving"
        : slope < -stableSlopeThreshold
          ? "declining"
          : "stable",
    slopePerMatch: round(slope),
    mean: round(yMean, 2),
    first: values[0]!.value,
    last: values.at(-1)!.value,
    sampleCount: values.length,
    methodologyVersion: TREND_METHOD_VERSION,
  };
}

export function evaluateImprovementGoal(
  goal: ImprovementGoalDefinition,
  snapshots: readonly PrivatePerformanceSnapshot[],
): ImprovementGoalEvaluation {
  if (!goal.goalId) throw new TypeError("goalId is required");
  if (
    !Number.isFinite(goal.targetValue) ||
    goal.targetValue < 0 ||
    goal.targetValue > 100
  ) {
    throw new RangeError("targetValue must be between 0 and 100");
  }
  if (!Number.isInteger(goal.minimumSnapshots) || goal.minimumSnapshots < 2) {
    throw new RangeError("minimumSnapshots must be an integer of at least 2");
  }

  const eligible = snapshots
    .map((snapshot) => ({
      snapshot,
      time: parseDateTime(snapshot.occurredAt, "snapshot.occurredAt"),
      value: snapshot.categoryScores[goal.category],
    }))
    .filter(
      (entry): entry is typeof entry & { value: number } =>
        entry.value !== undefined &&
        Number.isFinite(entry.value) &&
        entry.value >= 0 &&
        entry.value <= 100,
    )
    .sort((left, right) => right.time - left.time)
    .slice(0, goal.windowMatches);
  const trend = calculateScoreTrend(
    eligible.map((entry) => entry.snapshot),
    goal.category,
    goal.minimumSnapshots,
  );

  if (eligible.length < goal.minimumSnapshots) {
    return {
      goalId: goal.goalId,
      state: "insufficient_data",
      targetValue: goal.targetValue,
      direction: goal.direction,
      sampleCount: eligible.length,
      trend,
      methodologyVersion: GOAL_METHOD_VERSION,
    };
  }

  const currentValue = round(
    eligible.reduce((sum, entry) => sum + entry.value, 0) / eligible.length,
    2,
  );
  const achieved =
    goal.direction === "at_least"
      ? currentValue >= goal.targetValue
      : currentValue <= goal.targetValue;

  return {
    goalId: goal.goalId,
    state: achieved ? "achieved" : "active",
    currentValue,
    targetValue: goal.targetValue,
    direction: goal.direction,
    sampleCount: eligible.length,
    trend,
    methodologyVersion: GOAL_METHOD_VERSION,
  };
}

export function buildWeeklySummary(input: WeeklySummaryInput): WeeklySummary {
  const start = parseDateTime(input.periodStart, "periodStart");
  const end = parseDateTime(input.periodEnd, "periodEnd");
  parseDateTime(input.generatedAt, "generatedAt");
  if (end <= start || end - start > 8 * 24 * 60 * 60 * 1000) {
    throw new RangeError(
      "weekly summary period must be positive and at most 8 days",
    );
  }

  const findings = input.findings.filter((finding) => {
    const time = parseDateTime(finding.occurredAt, "finding.occurredAt");
    return time >= start && time < end;
  });
  const performanceSnapshots = input.performanceSnapshots.filter((snapshot) => {
    const time = parseDateTime(snapshot.occurredAt, "snapshot.occurredAt");
    return time >= start && time < end;
  });
  const matchTimes = new Map<string, number>();
  for (const finding of findings) {
    const time = Date.parse(finding.occurredAt);
    matchTimes.set(
      finding.matchId,
      Math.max(matchTimes.get(finding.matchId) ?? 0, time),
    );
  }
  for (const snapshot of performanceSnapshots) {
    const time = Date.parse(snapshot.occurredAt);
    matchTimes.set(
      snapshot.matchId,
      Math.max(matchTimes.get(snapshot.matchId) ?? 0, time),
    );
  }
  const matchIds = [...matchTimes.entries()]
    .sort(
      (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
    )
    .map(([matchId]) => matchId);
  const patterns = aggregateRepeatedPatterns(findings, matchIds, 10);
  const topStrength = patterns.find(
    (pattern) => pattern.severity === "positive",
  );
  const topFocus = patterns.find((pattern) => pattern.severity === "attention");
  const overallTrend = calculateScoreTrend(performanceSnapshots);

  return {
    status: matchIds.length > 0 ? "generated" : "no_data",
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    coveredMatches: matchIds.length,
    ...(topStrength ? { topStrength } : {}),
    ...(topFocus ? { topFocus } : {}),
    overallTrend,
    patternCount: patterns.length,
    findingCount: findings.length,
    methodologyVersion: WEEKLY_SUMMARY_METHOD_VERSION,
    generatedAt: input.generatedAt,
    limitations: [
      "Summary is descriptive and deterministic; it does not infer intent or causality.",
      "Only findings above the declared confidence threshold are counted.",
      "Missing or suppressed scores are not fabricated.",
    ],
  };
}
