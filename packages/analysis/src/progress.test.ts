import { describe, expect, it } from "vitest";

import { aggregateRepeatedPatterns, type FindingObservation } from "./patterns";
import {
  buildWeeklySummary,
  calculateScoreTrend,
  evaluateImprovementGoal,
  type PrivatePerformanceSnapshot,
} from "./progress";

function snapshot(
  index: number,
  score: number,
  categoryScore = score,
): PrivatePerformanceSnapshot {
  return {
    snapshotId: `snapshot-${index}`,
    matchId: `match-${index}`,
    occurredAt: `2026-07-${String(10 + index).padStart(2, "0")}T10:00:00.000Z`,
    score,
    categoryScores: { resource_efficiency: categoryScore },
  };
}

function finding(
  id: string,
  matchId: string,
  confidenceNumeric: number,
  severity: FindingObservation["severity"] = "attention",
): FindingObservation {
  return {
    findingId: id,
    matchId,
    ruleId: severity === "positive" ? "economy.strength" : "economy.focus",
    ruleVersion: "1.0.0",
    category: "resource_efficiency",
    severity,
    confidenceNumeric,
    occurredAt: "2026-07-15T10:00:00.000Z",
    suggestedActionKey: "review_resource_windows",
  };
}

describe("repeated progress analysis", () => {
  it("groups at most one rule occurrence per match and excludes weak evidence", () => {
    const patterns = aggregateRepeatedPatterns(
      [
        finding("f-1", "m-1", 0.7),
        finding("f-2", "m-1", 0.9),
        finding("f-3", "m-2", 0.8),
        finding("f-4", "m-3", 0.59),
      ],
      ["m-1", "m-2", "m-3"],
      10,
    );
    expect(patterns).toHaveLength(1);
    expect(patterns[0]).toMatchObject({ rawCount: 2, coveredMatches: 3 });
    expect(patterns[0]!.findingIds).toEqual(["f-2", "f-3"]);
    expect(patterns[0]!.weightedCount).toBeLessThan(2);
  });

  it("rejects duplicate match windows and duplicate finding IDs", () => {
    expect(() => aggregateRepeatedPatterns([], ["m-1", "m-1"], 10)).toThrow(
      /must not contain duplicates/,
    );
    expect(() =>
      aggregateRepeatedPatterns(
        [finding("same", "m-1", 0.8), finding("same", "m-2", 0.8)],
        ["m-1", "m-2"],
        10,
      ),
    ).toThrow(/findingId must be unique/);
  });

  it("computes a deterministic per-match trend and suppresses sparse windows", () => {
    const improving = calculateScoreTrend([
      snapshot(0, 40),
      snapshot(1, 50),
      snapshot(2, 60),
      snapshot(3, 70),
    ]);
    expect(improving).toMatchObject({
      status: "computed",
      direction: "improving",
      slopePerMatch: 10,
      mean: 55,
    });
    expect(calculateScoreTrend([snapshot(0, 50)])).toMatchObject({
      status: "insufficient_data",
      sampleCount: 1,
    });
  });

  it("evaluates a goal from the declared rolling category window", () => {
    const result = evaluateImprovementGoal(
      {
        goalId: "goal-1",
        category: "resource_efficiency",
        direction: "at_least",
        targetValue: 60,
        windowMatches: 10,
        minimumSnapshots: 4,
      },
      [
        snapshot(0, 40, 55),
        snapshot(1, 50, 60),
        snapshot(2, 60, 65),
        snapshot(3, 70, 70),
      ],
    );
    expect(result).toMatchObject({
      state: "achieved",
      currentValue: 62.5,
      sampleCount: 4,
    });
  });

  it("builds a structured weekly summary without invented prose", () => {
    const summary = buildWeeklySummary({
      periodStart: "2026-07-10T00:00:00.000Z",
      periodEnd: "2026-07-17T00:00:00.000Z",
      findings: [
        finding("attention-1", "match-1", 0.8),
        finding("attention-2", "match-2", 0.9),
        finding("positive-1", "match-3", 0.85, "positive"),
      ],
      performanceSnapshots: [
        snapshot(0, 40),
        snapshot(1, 50),
        snapshot(2, 60),
        snapshot(3, 70),
      ],
      generatedAt: "2026-07-17T01:00:00.000Z",
    });
    expect(summary).toMatchObject({
      status: "generated",
      coveredMatches: 4,
      findingCount: 3,
      patternCount: 2,
      topFocus: { rawCount: 2 },
      topStrength: { rawCount: 1 },
      overallTrend: { status: "computed", direction: "improving" },
    });
    expect(summary.limitations.join(" ")).toMatch(
      /descriptive and deterministic/,
    );
  });
});
