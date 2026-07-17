import type {
  PerformanceMetricInput,
  PerformanceMetricKey,
  PrivatePerformanceSnapshot,
} from "@summonstats/analysis";
import type { PublishPersonalAnalysisInput } from "@summonstats/database";
import { describe, expect, it, vi } from "vitest";

import {
  createPersonalAnalysisProcessor,
  PERSONAL_ANALYSIS_JOB_VERSION,
} from "./personal-analysis";

const generatedAt = "2026-07-16T12:00:00.000Z";

function metric(
  metricKey: PerformanceMetricKey,
  evidenceId: string,
  percentile: number,
): PerformanceMetricInput {
  return {
    status: "computed",
    metricKey,
    evidenceId,
    rawValue: percentile,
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
    winsorBounds: { lower: 0, upper: 100 },
    benchmarkVersion: "benchmark-v1",
    methodologyVersion: "benchmark-percentile-v1.0.0",
    limitations: ["Observational benchmark."],
  };
}

function snapshot(index: number): PrivatePerformanceSnapshot {
  return {
    snapshotId: `snapshot-${index}`,
    matchId: `mat_fixture_${index}`,
    occurredAt: `2026-07-${String(12 + index).padStart(2, "0")}T12:00:00.000Z`,
    score: 60 + index,
    categoryScores: { lane_execution: 60 + index },
  };
}

describe("personal analysis worker processor", () => {
  it("calculates deterministic private score and weekly summary before persistence", async () => {
    const publishAnalysis = vi.fn(
      async (input: PublishPersonalAnalysisInput) => {
        expect(input.ownerId).toMatch(/^usr_/);
        return {
          reportId: "rpt_01JZ8WQ4H8N5V2K3",
          state: "completed" as const,
        };
      },
    );
    const process = createPersonalAnalysisProcessor({ publishAnalysis });
    const metrics = [
      metric("cs_delta_10", "fact-1", 85),
      metric("gold_delta_10", "fact-2", 68),
      metric("cs_per_minute", "fact-3", 70),
      metric("gold_per_minute", "fact-4", 66),
      metric("kill_participation", "fact-5", 75),
      metric("damage_share", "fact-6", 73),
      metric("objective_participation", "fact-7", 64),
      metric("turret_participation", "fact-8", 62),
    ];

    await expect(
      process({
        ownerId: "usr_01JZ8WQ4H8N5V2K3",
        playerId: "ply_01JZ8WQ4H8N5V2K3",
        sourceWindowHash: "a".repeat(64),
        sourceWatermark: "normalized:26.14:20",
        windowMatches: 20,
        generatedAt,
        metrics,
        metricFindingContext: {
          matchId: "mat_fixture_metric_01",
          occurredAt: "2026-07-16T11:00:00.000Z",
        },
        findings: [
          {
            findingId: "source-finding-1",
            matchId: "mat_fixture_4",
            ruleId: "economy.cs-rate",
            ruleVersion: "1.0.0",
            category: "resource_efficiency",
            severity: "positive",
            confidenceNumeric: 0.82,
            occurredAt: "2026-07-16T11:00:00.000Z",
            evidence: [
              {
                factId: "fact-3",
                labelKey: "analysis.csPerMinute",
                value: 8.2,
                unit: "cs/min",
                reliability: "reliable",
              },
            ],
            limitations: ["Observational comparison."],
          },
        ],
        performanceSnapshots: [1, 2, 3, 4].map(snapshot),
        weeklyPeriod: {
          start: "2026-07-09T12:00:00.000Z",
          end: generatedAt,
        },
      }),
    ).resolves.toEqual({
      reportId: "rpt_01JZ8WQ4H8N5V2K3",
      state: "completed",
      scoreState: "computed",
    });

    expect(publishAnalysis).toHaveBeenCalledOnce();
    expect(publishAnalysis.mock.calls[0]?.[0]).toMatchObject({
      analysisVersion: PERSONAL_ANALYSIS_JOB_VERSION,
      score: { status: "computed", visibility: "private" },
      weeklySummary: { status: "generated", coveredMatches: 5 },
    });
    expect(publishAnalysis.mock.calls[0]?.[0].findings.length).toBeGreaterThan(
      1,
    );
    expect(JSON.stringify(publishAnalysis.mock.calls[0])).not.toMatch(
      /puuid|email/i,
    );
  });

  it("persists a suppressed result instead of inventing a low-sample score", async () => {
    const publishAnalysis = vi.fn(
      async (input: PublishPersonalAnalysisInput) => {
        expect(input.playerId).toMatch(/^ply_/);
        return {
          reportId: "rpt_01JZ8WQ4H8N5V2K3",
          state: "suppressed" as const,
        };
      },
    );
    const process = createPersonalAnalysisProcessor({ publishAnalysis });

    await expect(
      process({
        ownerId: "usr_01JZ8WQ4H8N5V2K3",
        playerId: "ply_01JZ8WQ4H8N5V2K3",
        sourceWindowHash: "b".repeat(64),
        sourceWatermark: "normalized:26.14:2",
        windowMatches: 20,
        generatedAt,
        metrics: [metric("cs_delta_10", "fact-1", 72)],
        findings: [],
        performanceSnapshots: [],
      }),
    ).resolves.toMatchObject({ state: "suppressed", scoreState: "suppressed" });
    expect(publishAnalysis.mock.calls[0]?.[0].score).toMatchObject({
      status: "suppressed",
      reason: "insufficient_categories",
    });
  });
});
