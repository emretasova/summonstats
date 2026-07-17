import {
  buildWeeklySummary,
  calculatePerformanceScore,
  generateDeterministicMetricFindings,
  type FindingObservation,
  type PerformanceMetricInput,
  type PrivatePerformanceSnapshot,
} from "@summonstats/analysis";
import type {
  PersistedFindingInput,
  PersonalAnalysisRepository,
  PublishPersonalAnalysisInput,
} from "@summonstats/database";

export const PERSONAL_ANALYSIS_JOB_VERSION = "personal-analysis-job-v1.0.0";

export interface PersonalAnalysisJobInput {
  ownerId: string;
  playerId: string;
  sourceWindowHash: string;
  sourceWatermark: string;
  windowMatches: 10 | 20 | 50;
  generatedAt: string;
  metrics: readonly PerformanceMetricInput[];
  findings: readonly PersistedFindingInput[];
  performanceSnapshots: readonly PrivatePerformanceSnapshot[];
  weeklyPeriod?: { start: string; end: string };
  metricFindingContext?: { matchId: string; occurredAt: string };
}

export interface PersonalAnalysisJobResult {
  reportId: string;
  state: "completed" | "suppressed";
  scoreState: "computed" | "suppressed";
}

export interface PersonalAnalysisPublisher {
  publishAnalysis(
    input: PublishPersonalAnalysisInput,
    now?: Date,
  ): ReturnType<PersonalAnalysisRepository["publishAnalysis"]>;
}

function assertOpaqueReference(value: string, prefix: "usr" | "ply") {
  if (!new RegExp(`^${prefix}_[A-Za-z0-9_-]{8,64}$`).test(value)) {
    throw new TypeError(`${prefix} opaque reference is invalid`);
  }
}

export function createPersonalAnalysisProcessor(
  publisher: PersonalAnalysisPublisher,
) {
  return async function processPersonalAnalysis(
    input: PersonalAnalysisJobInput,
  ): Promise<PersonalAnalysisJobResult> {
    assertOpaqueReference(input.ownerId, "usr");
    assertOpaqueReference(input.playerId, "ply");
    if (!/^[a-f0-9]{64}$/.test(input.sourceWindowHash)) {
      throw new TypeError("sourceWindowHash must be lowercase SHA-256 hex");
    }
    const generatedAt = new Date(input.generatedAt);
    if (Number.isNaN(generatedAt.getTime())) {
      throw new TypeError("generatedAt must be an ISO-compatible date-time");
    }

    const score = calculatePerformanceScore(input.metrics, {
      generatedAt: input.generatedAt,
      sourceWindowMatches: input.windowMatches,
    });
    const metricFindings = input.metricFindingContext
      ? generateDeterministicMetricFindings(
          input.metrics,
          input.metricFindingContext,
        ).map((finding): PersistedFindingInput => ({
          ...finding,
          evidence: [
            {
              factId: finding.evidenceId,
              labelKey: `analysis.metric.${finding.metricKey}`,
              value: finding.rawValue,
              reliability: "reliable",
            },
          ],
          comparisonCohort: {
            ...finding.cohort,
            rankBands: [...finding.cohort.rankBands],
            patches: [...finding.cohort.patches],
            fallbackLevel: finding.fallbackLevel,
          },
          sampleSize: finding.sampleSize,
          percentile: finding.percentile,
          limitations: [...finding.limitations],
        }))
      : [];
    const findings = [...input.findings, ...metricFindings];
    const weeklySummary = input.weeklyPeriod
      ? buildWeeklySummary({
          periodStart: input.weeklyPeriod.start,
          periodEnd: input.weeklyPeriod.end,
          findings: findings satisfies readonly FindingObservation[],
          performanceSnapshots: input.performanceSnapshots,
          generatedAt: input.generatedAt,
        })
      : undefined;

    const persisted = await publisher.publishAnalysis(
      {
        ownerId: input.ownerId,
        playerId: input.playerId,
        sourceWindowHash: input.sourceWindowHash,
        sourceWatermark: input.sourceWatermark,
        analysisVersion: PERSONAL_ANALYSIS_JOB_VERSION,
        windowMatches: input.windowMatches,
        findings,
        score,
        ...(weeklySummary ? { weeklySummary } : {}),
      },
      generatedAt,
    );

    return { ...persisted, scoreState: score.status };
  };
}
