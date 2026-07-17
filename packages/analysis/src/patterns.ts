import type { PerformanceCategory } from "./metrics";

export const REPEATED_PATTERN_METHOD_VERSION = "repeated-pattern-v1.0.0";
export type PatternWindow = 10 | 20 | 50;

export interface FindingObservation {
  findingId: string;
  matchId: string;
  ruleId: string;
  ruleVersion: string;
  category: PerformanceCategory;
  severity: "positive" | "neutral" | "attention";
  confidenceNumeric: number;
  occurredAt: string;
  suggestedActionKey?: string;
}

export interface RepeatedPattern {
  patternKey: string;
  ruleId: string;
  ruleVersion: string;
  category: PerformanceCategory;
  severity: FindingObservation["severity"];
  rawCount: number;
  coveredMatches: number;
  weightedCount: number;
  averageConfidence: number;
  findingIds: readonly string[];
  suggestedActionKey?: string;
  methodologyVersion: typeof REPEATED_PATTERN_METHOD_VERSION;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function aggregateRepeatedPatterns(
  findings: readonly FindingObservation[],
  matchIdsMostRecentFirst: readonly string[],
  window: PatternWindow,
  minimumConfidence = 0.6,
  halfLifeMatches = 20,
): readonly RepeatedPattern[] {
  if (
    !Number.isFinite(minimumConfidence) ||
    minimumConfidence < 0 ||
    minimumConfidence > 1
  ) {
    throw new RangeError("minimumConfidence must be between 0 and 1");
  }
  if (!Number.isFinite(halfLifeMatches) || halfLifeMatches <= 0) {
    throw new RangeError("halfLifeMatches must be positive");
  }

  const matchWindow = matchIdsMostRecentFirst.slice(0, window);
  if (new Set(matchWindow).size !== matchWindow.length) {
    throw new TypeError("matchIdsMostRecentFirst must not contain duplicates");
  }
  const findingIds = new Set<string>();
  for (const finding of findings) {
    if (findingIds.has(finding.findingId)) {
      throw new TypeError("findingId must be unique");
    }
    findingIds.add(finding.findingId);
  }

  const matchIndex = new Map(
    matchWindow.map((matchId, index) => [matchId, index]),
  );
  const grouped = new Map<
    string,
    {
      finding: FindingObservation;
      byMatch: Map<string, FindingObservation>;
    }
  >();

  for (const finding of findings) {
    const index = matchIndex.get(finding.matchId);
    if (
      index === undefined ||
      !Number.isFinite(finding.confidenceNumeric) ||
      finding.confidenceNumeric < minimumConfidence ||
      finding.confidenceNumeric > 1
    ) {
      continue;
    }

    const key = `${finding.ruleId}@${finding.ruleVersion}:${finding.severity}`;
    const group = grouped.get(key) ?? { finding, byMatch: new Map() };
    const current = group.byMatch.get(finding.matchId);
    if (!current || current.confidenceNumeric < finding.confidenceNumeric) {
      group.byMatch.set(finding.matchId, finding);
    }
    grouped.set(key, group);
  }

  return [...grouped.entries()]
    .map(([patternKey, group]): RepeatedPattern => {
      const observations = [...group.byMatch.values()];
      const weightedCount = observations.reduce((sum, finding) => {
        const index = matchIndex.get(finding.matchId)!;
        return (
          sum + 2 ** (-index / halfLifeMatches) * finding.confidenceNumeric
        );
      }, 0);
      const averageConfidence =
        observations.reduce(
          (sum, finding) => sum + finding.confidenceNumeric,
          0,
        ) / observations.length;

      return {
        patternKey,
        ruleId: group.finding.ruleId,
        ruleVersion: group.finding.ruleVersion,
        category: group.finding.category,
        severity: group.finding.severity,
        rawCount: observations.length,
        coveredMatches: matchWindow.length,
        weightedCount: round(weightedCount),
        averageConfidence: round(averageConfidence),
        findingIds: observations.map((finding) => finding.findingId).sort(),
        ...(group.finding.suggestedActionKey
          ? { suggestedActionKey: group.finding.suggestedActionKey }
          : {}),
        methodologyVersion: REPEATED_PATTERN_METHOD_VERSION,
      };
    })
    .sort(
      (left, right) =>
        right.weightedCount - left.weightedCount ||
        right.rawCount - left.rawCount ||
        left.patternKey.localeCompare(right.patternKey),
    );
}
