import { createHash } from "node:crypto";

import type {
  FindingObservation,
  PerformanceScoreOutcome,
  PrivatePerformanceSnapshot,
  WeeklySummary as AnalysisWeeklySummary,
} from "@summonstats/analysis";
import { evaluateImprovementGoal } from "@summonstats/analysis";
import type {
  CreateImprovementGoalRequest,
  ImprovementGoal,
  PersonalAnalysisFinding,
  PersonalAnalysisList,
  PersonalAnalysisScore,
  UpdateImprovementGoalRequest,
  WeeklySummary,
} from "@summonstats/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
} from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import { mapStoredAiExplanation } from "./ai-explanation-repository";
import {
  aiExplanations,
  analysisReports,
  applicationUsers,
  auditLogs,
  benchmarkSnapshots,
  improvementGoals,
  performanceScoreSnapshots,
  riotAccounts,
  structuredFindings,
  type StoredBenchmarkCohort,
  type StoredBenchmarkDistribution,
  type StoredFindingEvidence,
  type StoredWeeklySummaryPayload,
  userRiotAccountLinks,
  weeklySummaries,
} from "./schema";

export interface PersistedFindingInput extends FindingObservation {
  evidence: StoredFindingEvidence[];
  comparisonCohort?: StoredBenchmarkCohort;
  sampleSize?: number;
  percentile?: number;
  limitations: string[];
  benchmarkVersion?: string;
}

export interface PublishPersonalAnalysisInput {
  ownerId: string;
  playerId: string;
  sourceWindowHash: string;
  sourceWatermark: string;
  analysisVersion: string;
  windowMatches: 10 | 20 | 50;
  findings: PersistedFindingInput[];
  score: PerformanceScoreOutcome;
  weeklySummary?: AnalysisWeeklySummary;
}

export interface PublishBenchmarkSnapshotInput {
  metricKey: string;
  cohort: StoredBenchmarkCohort;
  distribution: StoredBenchmarkDistribution;
  sampleSize: number;
  effectiveSampleSize: number;
  benchmarkVersion: string;
  methodologyVersion: string;
  sourceWatermark: string;
  generatedAt: Date;
}

export interface PersonalAnalysisRepository {
  listForOwner(userId: string): Promise<PersonalAnalysisList>;
  createGoal(
    userId: string,
    request: CreateImprovementGoalRequest,
    now?: Date,
  ): Promise<ImprovementGoal>;
  updateGoal(
    userId: string,
    goalId: string,
    request: UpdateImprovementGoalRequest,
    now?: Date,
  ): Promise<ImprovementGoal>;
  publishAnalysis(
    input: PublishPersonalAnalysisInput,
    now?: Date,
  ): Promise<{ reportId: string; state: "completed" | "suppressed" }>;
  publishBenchmark(input: PublishBenchmarkSnapshotInput): Promise<void>;
}

export class PersonalAnalysisOwnershipRequiredError extends Error {
  constructor() {
    super("Verified Riot ownership is required for personal analysis.");
    this.name = "PersonalAnalysisOwnershipRequiredError";
  }
}

export class PersonalAnalysisNotFoundError extends Error {
  constructor(readonly resource: "goal" | "finding") {
    super(`Personal analysis ${resource} was not found.`);
    this.name = "PersonalAnalysisNotFoundError";
  }
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function basisPoints(value: number, scale: number): number {
  return Math.round(value * scale);
}

function confidenceLabel(value: number): "low" | "medium" | "high" {
  if (value >= 0.8) return "high";
  if (value >= 0.6) return "medium";
  return "low";
}

function mapScore(
  row: typeof performanceScoreSnapshots.$inferSelect,
  reportId: string,
): PersonalAnalysisScore {
  const base = {
    scoreId: row.publicId,
    reportId,
    visibility: "private" as const,
    sourceWindowMatches: row.sourceWindowMatches as 10 | 20 | 50,
    methodologyVersion: row.methodologyVersion,
    generatedAt: row.generatedAt.toISOString(),
  };
  if (row.status === "suppressed") {
    return {
      ...base,
      state: "suppressed",
      reason: (row.suppressionReason ?? "invalid_source_window") as
        | "insufficient_categories"
        | "excessive_missing_weight"
        | "invalid_source_window",
    };
  }
  const confidenceValue = (row.confidenceBasisPoints ?? 0) / 10_000;
  return {
    ...base,
    state: "computed",
    score: (row.scoreBasisPoints ?? 0) / 100,
    confidence: confidenceLabel(confidenceValue),
    confidenceValue,
    availableWeight: (row.availableWeightBasisPoints ?? 0) / 10_000,
    categories: (row.categoryScores ?? []).map((category) => ({
      category: category.category,
      score: category.score,
      baseWeight: category.baseWeight,
      appliedWeight: category.appliedWeight,
      evidenceCount: category.evidenceCount,
      confidence: category.confidenceNumeric,
      minimumEffectiveSample: category.minimumEffectiveSample,
    })),
    limitations: row.limitations,
  };
}

function mapGoal(
  row: typeof improvementGoals.$inferSelect,
  playerId: string,
): ImprovementGoal {
  return {
    goalId: row.publicId,
    playerId,
    category: row.category,
    direction: row.direction,
    targetValue: row.targetBasisPoints / 100,
    windowMatches: row.windowMatches as 10 | 20 | 50,
    minimumSnapshots: row.minimumSnapshots,
    status: row.status,
    ...(row.currentValueBasisPoints === null
      ? {}
      : { currentValue: row.currentValueBasisPoints / 100 }),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapFinding(
  row: typeof structuredFindings.$inferSelect,
  reportId: string,
): PersonalAnalysisFinding {
  return {
    findingId: row.publicId,
    reportId,
    matchId: row.matchId,
    ruleId: row.ruleId,
    ruleVersion: row.ruleVersion,
    category: row.category,
    severity: row.severity,
    occurredAt: row.occurredAt.toISOString(),
    evidence: row.evidence,
    ...(row.sampleSize === null ? {} : { sampleSize: row.sampleSize }),
    ...(row.percentileBasisPoints === null
      ? {}
      : { percentile: row.percentileBasisPoints / 100 }),
    confidenceValue: row.confidenceBasisPoints / 10_000,
    ...(row.suggestedActionKey
      ? { suggestedActionKey: row.suggestedActionKey }
      : {}),
    ...(row.benchmarkVersion ? { benchmarkVersion: row.benchmarkVersion } : {}),
    limitations: row.limitations,
  };
}

function mapTrend(
  value: Record<string, unknown>,
): WeeklySummary["overallTrend"] {
  if (value.status === "computed") {
    return {
      state: "computed",
      direction:
        value.direction === "improving" || value.direction === "declining"
          ? value.direction
          : "stable",
      slopePerMatch:
        typeof value.slopePerMatch === "number" ? value.slopePerMatch : 0,
      mean: typeof value.mean === "number" ? value.mean : 0,
      sampleCount:
        typeof value.sampleCount === "number" ? value.sampleCount : 4,
    };
  }
  return {
    state: "insufficient_data",
    sampleCount: typeof value.sampleCount === "number" ? value.sampleCount : 0,
    minimumSamples:
      typeof value.minimumSamples === "number" ? value.minimumSamples : 4,
  };
}

function mapWeeklySummary(
  row: typeof weeklySummaries.$inferSelect,
  playerId: string,
): WeeklySummary {
  return {
    summaryId: row.publicId,
    playerId,
    state: row.status,
    periodStart: row.periodStart.toISOString(),
    periodEnd: row.periodEnd.toISOString(),
    coveredMatches: row.payload.coveredMatches,
    patternCount: row.payload.patternCount,
    findingCount: row.payload.findingCount,
    overallTrend: mapTrend(row.payload.overallTrend),
    methodologyVersion: row.methodologyVersion,
    generatedAt: row.generatedAt.toISOString(),
    limitations: row.payload.limitations,
  };
}

function assertSha256(value: string, name: string) {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new TypeError(`${name} must be a lowercase SHA-256 digest`);
  }
}

function assertOpaqueOwnerAndPlayer(ownerId: string, playerId: string) {
  if (!/^usr_[A-Za-z0-9_-]{8,64}$/.test(ownerId)) {
    throw new TypeError("ownerId must be an opaque application user ID");
  }
  if (!/^ply_[A-Za-z0-9_-]{8,64}$/.test(playerId)) {
    throw new TypeError("playerId must be an opaque player ID");
  }
}

export function createPersonalAnalysisRepository(
  db: SummonStatsDatabase,
): PersonalAnalysisRepository {
  async function ownedAccounts(userId: string) {
    return db
      .select({
        riotAccountId: riotAccounts.id,
        playerId: riotAccounts.publicId,
        gameName: riotAccounts.currentGameName,
        tagLine: riotAccounts.currentTagLine,
      })
      .from(userRiotAccountLinks)
      .innerJoin(
        applicationUsers,
        eq(userRiotAccountLinks.userId, applicationUsers.id),
      )
      .innerJoin(
        riotAccounts,
        eq(userRiotAccountLinks.riotAccountId, riotAccounts.id),
      )
      .where(
        and(
          eq(userRiotAccountLinks.userId, userId),
          eq(userRiotAccountLinks.relationship, "owned"),
          eq(userRiotAccountLinks.evidenceType, "rso"),
          isNotNull(userRiotAccountLinks.verifiedAt),
          isNull(userRiotAccountLinks.revokedAt),
          eq(applicationUsers.lifecycleState, "active"),
          eq(riotAccounts.lifecycleState, "active"),
        ),
      )
      .orderBy(asc(riotAccounts.publicId));
  }

  async function requireOwnedAccount(userId: string, playerId: string) {
    const accounts = await ownedAccounts(userId);
    const account = accounts.find(
      (candidate) => candidate.playerId === playerId,
    );
    if (!account) throw new PersonalAnalysisOwnershipRequiredError();
    return account;
  }

  return {
    async listForOwner(userId) {
      const accounts = await ownedAccounts(userId);
      if (accounts.length === 0) {
        return {
          availability: "requires_verified_riot_ownership",
          items: [],
        };
      }

      const items = await Promise.all(
        accounts.map(async (account) => {
          const [
            reportCountRows,
            scores,
            findings,
            explanations,
            goals,
            summaries,
          ] = await Promise.all([
            db
              .select({ value: count() })
              .from(analysisReports)
              .where(
                and(
                  eq(analysisReports.userId, userId),
                  eq(analysisReports.riotAccountId, account.riotAccountId),
                ),
              ),
            db
              .select({
                score: performanceScoreSnapshots,
                reportPublicId: analysisReports.publicId,
              })
              .from(performanceScoreSnapshots)
              .innerJoin(
                analysisReports,
                eq(performanceScoreSnapshots.reportId, analysisReports.id),
              )
              .where(
                and(
                  eq(performanceScoreSnapshots.userId, userId),
                  eq(
                    performanceScoreSnapshots.riotAccountId,
                    account.riotAccountId,
                  ),
                ),
              )
              .orderBy(desc(performanceScoreSnapshots.generatedAt))
              .limit(1),
            db
              .select({
                finding: structuredFindings,
                reportPublicId: analysisReports.publicId,
              })
              .from(structuredFindings)
              .innerJoin(
                analysisReports,
                eq(structuredFindings.reportId, analysisReports.id),
              )
              .where(
                and(
                  eq(analysisReports.userId, userId),
                  eq(analysisReports.riotAccountId, account.riotAccountId),
                ),
              )
              .orderBy(desc(structuredFindings.occurredAt))
              .limit(20),
            db
              .select({
                explanation: aiExplanations,
                reportPublicId: analysisReports.publicId,
              })
              .from(aiExplanations)
              .innerJoin(
                analysisReports,
                eq(aiExplanations.reportId, analysisReports.id),
              )
              .where(
                and(
                  eq(aiExplanations.userId, userId),
                  eq(aiExplanations.riotAccountId, account.riotAccountId),
                ),
              )
              .orderBy(desc(aiExplanations.requestedAt))
              .limit(20),
            db
              .select()
              .from(improvementGoals)
              .where(
                and(
                  eq(improvementGoals.userId, userId),
                  eq(improvementGoals.riotAccountId, account.riotAccountId),
                ),
              )
              .orderBy(desc(improvementGoals.createdAt))
              .limit(100),
            db
              .select()
              .from(weeklySummaries)
              .where(
                and(
                  eq(weeklySummaries.userId, userId),
                  eq(weeklySummaries.riotAccountId, account.riotAccountId),
                ),
              )
              .orderBy(desc(weeklySummaries.periodEnd))
              .limit(8),
          ]);
          const scoreRow = scores[0];
          const latestScore = scoreRow
            ? mapScore(scoreRow.score, scoreRow.reportPublicId)
            : undefined;
          return {
            playerId: account.playerId,
            currentRiotId: {
              gameName: account.gameName,
              tagLine: account.tagLine,
            },
            reportCount: reportCountRows[0]?.value ?? 0,
            ...(latestScore ? { latestScore } : {}),
            recentFindings: findings.map(({ finding, reportPublicId }) =>
              mapFinding(finding, reportPublicId),
            ),
            explanations: explanations.map(({ explanation, reportPublicId }) =>
              mapStoredAiExplanation(explanation, reportPublicId),
            ),
            goals: goals.map((goal) => mapGoal(goal, account.playerId)),
            weeklySummaries: summaries.map((summary) =>
              mapWeeklySummary(summary, account.playerId),
            ),
          };
        }),
      );
      const ready = items.some(
        (item) =>
          item.latestScore !== undefined || item.weeklySummaries.length > 0,
      );
      return {
        availability: ready ? "ready" : "awaiting_benchmarks",
        items,
      };
    },

    async createGoal(userId, request, now = new Date()) {
      const account = await requireOwnedAccount(userId, request.playerId);
      if (request.minimumSnapshots > request.windowMatches) {
        throw new RangeError("minimumSnapshots cannot exceed windowMatches");
      }
      if (request.sourceFindingIds.length > 0) {
        const rows = await db
          .select({ publicId: structuredFindings.publicId })
          .from(structuredFindings)
          .innerJoin(
            analysisReports,
            eq(structuredFindings.reportId, analysisReports.id),
          )
          .where(
            and(
              eq(analysisReports.userId, userId),
              eq(analysisReports.riotAccountId, account.riotAccountId),
              inArray(structuredFindings.publicId, request.sourceFindingIds),
            ),
          );
        if (rows.length !== request.sourceFindingIds.length) {
          throw new PersonalAnalysisNotFoundError("finding");
        }
      }
      const [goal] = await db
        .insert(improvementGoals)
        .values({
          userId,
          riotAccountId: account.riotAccountId,
          category: request.category,
          direction: request.direction,
          targetBasisPoints: basisPoints(request.targetValue, 100),
          windowMatches: request.windowMatches,
          minimumSnapshots: request.minimumSnapshots,
          sourceFindingIds: request.sourceFindingIds,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      if (!goal) throw new Error("Goal insert did not return a row.");
      return mapGoal(goal, account.playerId);
    },

    async updateGoal(userId, goalId, request, now = new Date()) {
      const [goal] = await db
        .select()
        .from(improvementGoals)
        .where(
          and(
            eq(improvementGoals.userId, userId),
            eq(improvementGoals.publicId, goalId),
          ),
        )
        .limit(1);
      if (!goal) throw new PersonalAnalysisNotFoundError("goal");
      const [account] = await db
        .select({ playerId: riotAccounts.publicId })
        .from(riotAccounts)
        .where(eq(riotAccounts.id, goal.riotAccountId))
        .limit(1);
      if (!account) throw new PersonalAnalysisNotFoundError("goal");
      await requireOwnedAccount(userId, account.playerId);
      const [updated] = await db
        .update(improvementGoals)
        .set({ status: request.status, updatedAt: now })
        .where(eq(improvementGoals.id, goal.id))
        .returning();
      if (!updated) throw new PersonalAnalysisNotFoundError("goal");
      return mapGoal(updated, account.playerId);
    },

    async publishAnalysis(input, now = new Date()) {
      assertOpaqueOwnerAndPlayer(input.ownerId, input.playerId);
      assertSha256(input.sourceWindowHash, "sourceWindowHash");
      return db.transaction(async (tx) => {
        const [owner] = await tx
          .select({ id: applicationUsers.id })
          .from(applicationUsers)
          .where(
            and(
              eq(applicationUsers.publicId, input.ownerId),
              eq(applicationUsers.lifecycleState, "active"),
            ),
          )
          .limit(1);
        if (!owner) throw new PersonalAnalysisOwnershipRequiredError();
        const [account] = await tx
          .select({ id: riotAccounts.id })
          .from(userRiotAccountLinks)
          .innerJoin(
            riotAccounts,
            eq(userRiotAccountLinks.riotAccountId, riotAccounts.id),
          )
          .where(
            and(
              eq(userRiotAccountLinks.userId, owner.id),
              eq(riotAccounts.publicId, input.playerId),
              eq(riotAccounts.lifecycleState, "active"),
              eq(userRiotAccountLinks.relationship, "owned"),
              eq(userRiotAccountLinks.evidenceType, "rso"),
              isNotNull(userRiotAccountLinks.verifiedAt),
              isNull(userRiotAccountLinks.revokedAt),
            ),
          )
          .limit(1);
        if (!account) throw new PersonalAnalysisOwnershipRequiredError();

        const [existing] = await tx
          .select()
          .from(analysisReports)
          .where(
            and(
              eq(analysisReports.userId, owner.id),
              eq(analysisReports.riotAccountId, account.id),
              eq(analysisReports.sourceWindowHash, input.sourceWindowHash),
              eq(analysisReports.analysisVersion, input.analysisVersion),
            ),
          )
          .limit(1);
        let report = existing;
        if (!report) {
          [report] = await tx
            .insert(analysisReports)
            .values({
              userId: owner.id,
              riotAccountId: account.id,
              windowMatches: input.windowMatches,
              sourceWindowHash: input.sourceWindowHash,
              sourceWatermark: input.sourceWatermark,
              analysisVersion: input.analysisVersion,
              createdAt: now,
              updatedAt: now,
            })
            .returning();
        }
        if (!report)
          throw new Error("Analysis report insert did not return a row.");
        if (report.status === "completed" || report.status === "suppressed") {
          return { reportId: report.publicId, state: report.status };
        }

        for (const finding of input.findings) {
          await tx
            .insert(structuredFindings)
            .values({
              reportId: report.id,
              matchId: finding.matchId,
              ruleId: finding.ruleId,
              ruleVersion: finding.ruleVersion,
              category: finding.category,
              severity: finding.severity,
              occurredAt: new Date(finding.occurredAt),
              evidence: finding.evidence,
              comparisonCohort: finding.comparisonCohort,
              sampleSize: finding.sampleSize,
              percentileBasisPoints:
                finding.percentile === undefined
                  ? undefined
                  : basisPoints(finding.percentile, 100),
              confidenceBasisPoints: basisPoints(
                finding.confidenceNumeric,
                10_000,
              ),
              suggestedActionKey: finding.suggestedActionKey,
              limitations: finding.limitations,
              benchmarkVersion: finding.benchmarkVersion,
              createdAt: now,
            })
            .onConflictDoNothing();
        }

        const score = input.score;
        await tx
          .insert(performanceScoreSnapshots)
          .values(
            score.status === "computed"
              ? {
                  reportId: report.id,
                  userId: owner.id,
                  riotAccountId: account.id,
                  status: "computed",
                  scoreBasisPoints: basisPoints(score.score, 100),
                  confidenceBasisPoints: basisPoints(
                    score.confidenceNumeric,
                    10_000,
                  ),
                  availableWeightBasisPoints: basisPoints(
                    score.availableWeight,
                    10_000,
                  ),
                  categoryScores: score.categoryScores.map((category) => ({
                    ...category,
                    evidenceIds: [...category.evidenceIds],
                  })),
                  limitations: [...score.limitations],
                  sourceWindowMatches: input.windowMatches,
                  methodologyVersion: score.methodologyVersion,
                  generatedAt: new Date(score.generatedAt),
                  createdAt: now,
                }
              : {
                  reportId: report.id,
                  userId: owner.id,
                  riotAccountId: account.id,
                  status: "suppressed",
                  suppressionReason: score.reason,
                  limitations: [],
                  sourceWindowMatches: input.windowMatches,
                  methodologyVersion: score.methodologyVersion,
                  generatedAt: new Date(score.generatedAt),
                  createdAt: now,
                },
          )
          .onConflictDoNothing({ target: performanceScoreSnapshots.reportId });

        if (score.status === "computed") {
          const activeGoals = await tx
            .select()
            .from(improvementGoals)
            .where(
              and(
                eq(improvementGoals.userId, owner.id),
                eq(improvementGoals.riotAccountId, account.id),
                eq(improvementGoals.status, "active"),
              ),
            );
          if (activeGoals.length > 0) {
            const storedScores = await tx
              .select({
                score: performanceScoreSnapshots,
                reportPublicId: analysisReports.publicId,
              })
              .from(performanceScoreSnapshots)
              .innerJoin(
                analysisReports,
                eq(performanceScoreSnapshots.reportId, analysisReports.id),
              )
              .where(
                and(
                  eq(performanceScoreSnapshots.userId, owner.id),
                  eq(performanceScoreSnapshots.riotAccountId, account.id),
                  eq(performanceScoreSnapshots.status, "computed"),
                ),
              )
              .orderBy(desc(performanceScoreSnapshots.generatedAt))
              .limit(50);
            const snapshots: PrivatePerformanceSnapshot[] = storedScores.map(
              ({ score: stored, reportPublicId }) => ({
                snapshotId: stored.publicId,
                matchId: reportPublicId,
                occurredAt: stored.generatedAt.toISOString(),
                score: (stored.scoreBasisPoints ?? 0) / 100,
                categoryScores: Object.fromEntries(
                  (stored.categoryScores ?? []).map((category) => [
                    category.category,
                    category.score,
                  ]),
                ),
              }),
            );
            for (const goal of activeGoals) {
              const evaluation = evaluateImprovementGoal(
                {
                  goalId: goal.publicId,
                  category: goal.category,
                  direction: goal.direction,
                  targetValue: goal.targetBasisPoints / 100,
                  windowMatches: goal.windowMatches as 10 | 20 | 50,
                  minimumSnapshots: goal.minimumSnapshots,
                },
                snapshots,
              );
              await tx
                .update(improvementGoals)
                .set({
                  currentValueBasisPoints:
                    evaluation.currentValue === undefined
                      ? null
                      : basisPoints(evaluation.currentValue, 100),
                  status:
                    evaluation.state === "achieved" ? "achieved" : "active",
                  achievedAt: evaluation.state === "achieved" ? now : null,
                  updatedAt: now,
                })
                .where(eq(improvementGoals.id, goal.id));
            }
          }
        }

        if (input.weeklySummary) {
          const summary = input.weeklySummary;
          const payload: StoredWeeklySummaryPayload = {
            coveredMatches: summary.coveredMatches,
            patternCount: summary.patternCount,
            findingCount: summary.findingCount,
            ...(summary.topStrength
              ? { topStrength: { ...summary.topStrength } }
              : {}),
            ...(summary.topFocus ? { topFocus: { ...summary.topFocus } } : {}),
            overallTrend: { ...summary.overallTrend },
            limitations: [...summary.limitations],
          };
          await tx
            .insert(weeklySummaries)
            .values({
              userId: owner.id,
              riotAccountId: account.id,
              status: summary.status,
              periodStart: new Date(summary.periodStart),
              periodEnd: new Date(summary.periodEnd),
              payload,
              methodologyVersion: summary.methodologyVersion,
              generatedAt: new Date(summary.generatedAt),
              createdAt: now,
            })
            .onConflictDoNothing();
        }

        const finalStatus =
          score.status === "computed" ? "completed" : "suppressed";
        await tx
          .update(analysisReports)
          .set({
            status: finalStatus,
            generatedAt: new Date(score.generatedAt),
            updatedAt: now,
          })
          .where(eq(analysisReports.id, report.id));
        await tx
          .insert(auditLogs)
          .values({
            actorType: "system",
            action: "personal_analysis.published",
            targetType: "analysis_report",
            targetRef: report.publicId,
            operationKey: digest(
              `personal-analysis-publish-v1:${report.publicId}:${input.analysisVersion}`,
            ),
            metadata: {
              status: finalStatus,
              windowMatches: input.windowMatches,
              findingCount: input.findings.length,
            },
            createdAt: now,
          })
          .onConflictDoNothing({ target: auditLogs.operationKey });
        return { reportId: report.publicId, state: finalStatus };
      });
    },

    async publishBenchmark(input) {
      if (input.sampleSize < 500 || input.effectiveSampleSize < 500) {
        throw new RangeError(
          "Published benchmarks require 500 effective samples.",
        );
      }
      if (input.effectiveSampleSize > input.sampleSize) {
        throw new RangeError("effectiveSampleSize cannot exceed sampleSize");
      }
      const cohortKeyHash = digest(
        JSON.stringify([
          "benchmark-cohort-v1",
          input.cohort.championId ?? null,
          input.cohort.role,
          input.cohort.rankBands,
          input.cohort.patches,
          input.cohort.durationBucket,
          input.cohort.regionScope,
          input.cohort.fallbackLevel,
        ]),
      );
      await db
        .insert(benchmarkSnapshots)
        .values({ ...input, cohortKeyHash })
        .onConflictDoNothing({
          target: [
            benchmarkSnapshots.metricKey,
            benchmarkSnapshots.cohortKeyHash,
            benchmarkSnapshots.benchmarkVersion,
          ],
        });
    },
  };
}
