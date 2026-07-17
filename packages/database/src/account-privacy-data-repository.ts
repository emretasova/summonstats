import { createHash } from "node:crypto";

import { and, asc, eq, gt, inArray, isNotNull, isNull, lte } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import type { AccountPrivacyJobClaim } from "./privacy-job-repository";
import {
  accountPrivacyRequests,
  aiExplanations,
  analysisReports,
  applicationDevices,
  applicationUsers,
  auditLogs,
  authIdentities,
  authSessions,
  authVerificationTokens,
  jobRuns,
  improvementGoals,
  performanceScoreSnapshots,
  riotAccounts,
  roleGrants,
  savedMatchups,
  structuredFindings,
  type StoredAiExplanationPayload,
  type StoredFindingEvidence,
  type StoredWeeklySummaryPayload,
  suppressionTombstones,
  userPreferences,
  userRiotAccountLinks,
  weeklySummaries,
} from "./schema";

export interface AccountExportSnapshot {
  schemaVersion: "account-export-v3";
  generatedAt: string;
  account: {
    userId: string;
    email: string;
    name: string | null;
    emailVerified: boolean;
    locale: "en" | "tr";
    timezone: string;
    createdAt: string;
  };
  preferences: {
    analyticsConsent: boolean;
    productEmailConsent: boolean;
  };
  savedPlayers: Array<{
    playerId: string;
    relationship: "saved" | "followed" | "owned";
    savedAt: string;
  }>;
  savedMatchups: Array<{
    championId: number;
    opponentChampionId: number;
    role: "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
    savedAt: string;
  }>;
  devices: Array<{
    deviceId: string;
    displayName: string;
    createdAt: string;
    lastSeenAt: string | null;
    revokedAt: string | null;
  }>;
  roles: Array<{
    role: "admin" | "analyst" | "support";
    grantedAt: string;
  }>;
  privacyRequests: Array<{
    requestId: string;
    requestType: "export" | "delete";
    status: "requested" | "processing" | "completed" | "failed" | "expired";
    requestedAt: string;
    completedAt: string | null;
  }>;
  personalAnalysis: {
    reports: Array<{
      reportId: string;
      playerId: string;
      status: "pending" | "completed" | "suppressed" | "failed";
      windowMatches: number;
      analysisVersion: string;
      generatedAt: string | null;
    }>;
    findings: Array<{
      findingId: string;
      reportId: string;
      matchId: string;
      ruleId: string;
      ruleVersion: string;
      category: string;
      severity: string;
      evidence: StoredFindingEvidence[];
      confidence: number;
      limitations: string[];
    }>;
    explanations: Array<{
      explanationId: string;
      reportId: string;
      status: "pending" | "processing" | "generated" | "fallback" | "failed";
      locale: "en" | "tr";
      detail: string;
      tone: string;
      sourceFindingIds: string[];
      promptVersion: string;
      responseSchemaVersion: string;
      payload: StoredAiExplanationPayload | null;
      fallbackReason: string | null;
      safeErrorCode: string | null;
      providerId: string | null;
      modelId: string | null;
      inputTokens: number | null;
      outputTokens: number | null;
      costMicros: number | null;
      requestedAt: string;
      generatedAt: string | null;
    }>;
    scores: Array<{
      scoreId: string;
      reportId: string;
      status: "computed" | "suppressed";
      score: number | null;
      confidence: number | null;
      methodologyVersion: string;
      generatedAt: string;
    }>;
    goals: Array<{
      goalId: string;
      playerId: string;
      category: string;
      direction: string;
      targetValue: number;
      windowMatches: number;
      status: string;
      createdAt: string;
    }>;
    weeklySummaries: Array<{
      summaryId: string;
      playerId: string;
      status: "generated" | "no_data";
      periodStart: string;
      periodEnd: string;
      payload: StoredWeeklySummaryPayload;
      methodologyVersion: string;
    }>;
  };
}

export interface AccountExportDownloadRecord {
  requestId: string;
  objectKey: string;
  expiresAt: Date;
  contentSha256: string;
  byteLength: number;
  keyVersion: number;
}

export interface ExpiredAccountExportArtifact {
  requestId: string;
  objectKey: string;
}

export interface AccountPurgePreparation {
  objectKeys: string[];
}

export interface AccountPurgeResult {
  ownedRiotAccounts: number;
  exportArtifacts: number;
  rebuildJobs: number;
}

export interface AccountPrivacyDataRepository {
  buildExportSnapshot(
    request: AccountPrivacyJobClaim,
    now?: Date,
  ): Promise<AccountExportSnapshot>;
  getExportDownload(
    userId: string,
    requestId: string,
    now?: Date,
  ): Promise<AccountExportDownloadRecord | null>;
  listExpiredExports(
    now?: Date,
    limit?: number,
  ): Promise<ExpiredAccountExportArtifact[]>;
  markExportDeleted(
    requestId: string,
    objectKey: string,
    now?: Date,
  ): Promise<void>;
  prepareAccountPurge(
    request: AccountPrivacyJobClaim,
  ): Promise<AccountPurgePreparation>;
  commitAccountPurge(
    request: AccountPrivacyJobClaim,
    now?: Date,
  ): Promise<AccountPurgeResult>;
}

export class AccountPrivacyDataNotFoundError extends Error {
  constructor() {
    super("Account privacy data was not found.");
    this.name = "AccountPrivacyDataNotFoundError";
  }
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function assertLimit(limit: number) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Account export cleanup limit must be from 1 to 100.");
  }
}

export function createAccountPrivacyDataRepository(
  db: SummonStatsDatabase,
): AccountPrivacyDataRepository {
  return {
    async buildExportSnapshot(request, now = new Date()) {
      if (request.requestType !== "export") {
        throw new Error("Only export claims can build account snapshots.");
      }
      const [account] = await db
        .select()
        .from(applicationUsers)
        .where(eq(applicationUsers.id, request.userId))
        .limit(1);
      if (!account || account.lifecycleState === "deleted") {
        throw new AccountPrivacyDataNotFoundError();
      }
      const [privacyRequest] = await db
        .select({ id: accountPrivacyRequests.id })
        .from(accountPrivacyRequests)
        .where(
          and(
            eq(accountPrivacyRequests.publicId, request.requestId),
            eq(accountPrivacyRequests.userId, request.userId),
            eq(accountPrivacyRequests.requestType, "export"),
            eq(accountPrivacyRequests.status, "processing"),
          ),
        )
        .limit(1);
      if (!privacyRequest) throw new AccountPrivacyDataNotFoundError();

      const [
        preferences,
        savedPlayerRows,
        savedMatchupRows,
        deviceRows,
        roleRows,
        privacyRows,
        reportRows,
        findingRows,
        explanationRows,
        scoreRows,
        goalRows,
        weeklyRows,
      ] = await Promise.all([
        db
          .select()
          .from(userPreferences)
          .where(eq(userPreferences.userId, request.userId))
          .limit(1),
        db
          .select({
            playerId: riotAccounts.publicId,
            relationship: userRiotAccountLinks.relationship,
            savedAt: userRiotAccountLinks.createdAt,
          })
          .from(userRiotAccountLinks)
          .innerJoin(
            riotAccounts,
            eq(userRiotAccountLinks.riotAccountId, riotAccounts.id),
          )
          .where(eq(userRiotAccountLinks.userId, request.userId))
          .orderBy(asc(userRiotAccountLinks.createdAt)),
        db
          .select()
          .from(savedMatchups)
          .where(eq(savedMatchups.userId, request.userId))
          .orderBy(asc(savedMatchups.createdAt)),
        db
          .select()
          .from(applicationDevices)
          .where(eq(applicationDevices.userId, request.userId))
          .orderBy(asc(applicationDevices.createdAt)),
        db
          .select({ role: roleGrants.role, grantedAt: roleGrants.grantedAt })
          .from(roleGrants)
          .where(
            and(
              eq(roleGrants.userId, request.userId),
              isNull(roleGrants.revokedAt),
            ),
          )
          .orderBy(asc(roleGrants.grantedAt)),
        db
          .select()
          .from(accountPrivacyRequests)
          .where(eq(accountPrivacyRequests.userId, request.userId))
          .orderBy(asc(accountPrivacyRequests.requestedAt)),
        db
          .select({
            reportId: analysisReports.publicId,
            playerId: riotAccounts.publicId,
            status: analysisReports.status,
            windowMatches: analysisReports.windowMatches,
            analysisVersion: analysisReports.analysisVersion,
            generatedAt: analysisReports.generatedAt,
          })
          .from(analysisReports)
          .innerJoin(
            riotAccounts,
            eq(analysisReports.riotAccountId, riotAccounts.id),
          )
          .where(eq(analysisReports.userId, request.userId))
          .orderBy(asc(analysisReports.createdAt)),
        db
          .select({
            findingId: structuredFindings.publicId,
            reportId: analysisReports.publicId,
            matchId: structuredFindings.matchId,
            ruleId: structuredFindings.ruleId,
            ruleVersion: structuredFindings.ruleVersion,
            category: structuredFindings.category,
            severity: structuredFindings.severity,
            evidence: structuredFindings.evidence,
            confidenceBasisPoints: structuredFindings.confidenceBasisPoints,
            limitations: structuredFindings.limitations,
          })
          .from(structuredFindings)
          .innerJoin(
            analysisReports,
            eq(structuredFindings.reportId, analysisReports.id),
          )
          .where(eq(analysisReports.userId, request.userId))
          .orderBy(asc(structuredFindings.occurredAt)),
        db
          .select({
            explanationId: aiExplanations.publicId,
            reportId: analysisReports.publicId,
            status: aiExplanations.status,
            locale: aiExplanations.locale,
            detail: aiExplanations.detail,
            tone: aiExplanations.tone,
            sourceFindingIds: aiExplanations.sourceFindingIds,
            promptVersion: aiExplanations.promptVersion,
            responseSchemaVersion: aiExplanations.responseSchemaVersion,
            payload: aiExplanations.payload,
            fallbackReason: aiExplanations.fallbackReason,
            safeErrorCode: aiExplanations.safeErrorCode,
            providerId: aiExplanations.providerId,
            modelId: aiExplanations.modelId,
            inputTokens: aiExplanations.inputTokens,
            outputTokens: aiExplanations.outputTokens,
            costMicros: aiExplanations.costMicros,
            requestedAt: aiExplanations.requestedAt,
            generatedAt: aiExplanations.generatedAt,
          })
          .from(aiExplanations)
          .innerJoin(
            analysisReports,
            eq(aiExplanations.reportId, analysisReports.id),
          )
          .where(eq(aiExplanations.userId, request.userId))
          .orderBy(asc(aiExplanations.requestedAt)),
        db
          .select({
            scoreId: performanceScoreSnapshots.publicId,
            reportId: analysisReports.publicId,
            status: performanceScoreSnapshots.status,
            scoreBasisPoints: performanceScoreSnapshots.scoreBasisPoints,
            confidenceBasisPoints:
              performanceScoreSnapshots.confidenceBasisPoints,
            methodologyVersion: performanceScoreSnapshots.methodologyVersion,
            generatedAt: performanceScoreSnapshots.generatedAt,
          })
          .from(performanceScoreSnapshots)
          .innerJoin(
            analysisReports,
            eq(performanceScoreSnapshots.reportId, analysisReports.id),
          )
          .where(eq(performanceScoreSnapshots.userId, request.userId))
          .orderBy(asc(performanceScoreSnapshots.generatedAt)),
        db
          .select({
            goalId: improvementGoals.publicId,
            playerId: riotAccounts.publicId,
            category: improvementGoals.category,
            direction: improvementGoals.direction,
            targetBasisPoints: improvementGoals.targetBasisPoints,
            windowMatches: improvementGoals.windowMatches,
            status: improvementGoals.status,
            createdAt: improvementGoals.createdAt,
          })
          .from(improvementGoals)
          .innerJoin(
            riotAccounts,
            eq(improvementGoals.riotAccountId, riotAccounts.id),
          )
          .where(eq(improvementGoals.userId, request.userId))
          .orderBy(asc(improvementGoals.createdAt)),
        db
          .select({
            summaryId: weeklySummaries.publicId,
            playerId: riotAccounts.publicId,
            status: weeklySummaries.status,
            periodStart: weeklySummaries.periodStart,
            periodEnd: weeklySummaries.periodEnd,
            payload: weeklySummaries.payload,
            methodologyVersion: weeklySummaries.methodologyVersion,
          })
          .from(weeklySummaries)
          .innerJoin(
            riotAccounts,
            eq(weeklySummaries.riotAccountId, riotAccounts.id),
          )
          .where(eq(weeklySummaries.userId, request.userId))
          .orderBy(asc(weeklySummaries.periodStart)),
      ]);
      const preference = preferences[0];
      return {
        schemaVersion: "account-export-v3",
        generatedAt: now.toISOString(),
        account: {
          userId: account.publicId,
          email: account.email,
          name: account.name,
          emailVerified: account.emailVerified !== null,
          locale: account.locale,
          timezone: account.timezone,
          createdAt: account.createdAt.toISOString(),
        },
        preferences: {
          analyticsConsent: preference?.analyticsConsent ?? false,
          productEmailConsent: preference?.productEmailConsent ?? false,
        },
        savedPlayers: savedPlayerRows.map((row) => ({
          playerId: row.playerId,
          relationship: row.relationship,
          savedAt: row.savedAt.toISOString(),
        })),
        savedMatchups: savedMatchupRows.map((row) => ({
          championId: row.championId,
          opponentChampionId: row.opponentChampionId,
          role: row.role,
          savedAt: row.createdAt.toISOString(),
        })),
        devices: deviceRows.map((row) => ({
          deviceId: row.publicId,
          displayName: row.displayName,
          createdAt: row.createdAt.toISOString(),
          lastSeenAt: row.lastSeenAt?.toISOString() ?? null,
          revokedAt: row.revokedAt?.toISOString() ?? null,
        })),
        roles: roleRows.map((row) => ({
          role: row.role,
          grantedAt: row.grantedAt.toISOString(),
        })),
        privacyRequests: privacyRows.map((row) => ({
          requestId: row.publicId,
          requestType: row.requestType,
          status: row.status,
          requestedAt: row.requestedAt.toISOString(),
          completedAt: row.completedAt?.toISOString() ?? null,
        })),
        personalAnalysis: {
          reports: reportRows.map((row) => ({
            ...row,
            generatedAt: row.generatedAt?.toISOString() ?? null,
          })),
          findings: findingRows.map((row) => ({
            findingId: row.findingId,
            reportId: row.reportId,
            matchId: row.matchId,
            ruleId: row.ruleId,
            ruleVersion: row.ruleVersion,
            category: row.category,
            severity: row.severity,
            evidence: row.evidence,
            confidence: row.confidenceBasisPoints / 10_000,
            limitations: row.limitations,
          })),
          explanations: explanationRows.map((row) => ({
            ...row,
            requestedAt: row.requestedAt.toISOString(),
            generatedAt: row.generatedAt?.toISOString() ?? null,
          })),
          scores: scoreRows.map((row) => ({
            scoreId: row.scoreId,
            reportId: row.reportId,
            status: row.status,
            score:
              row.scoreBasisPoints === null ? null : row.scoreBasisPoints / 100,
            confidence:
              row.confidenceBasisPoints === null
                ? null
                : row.confidenceBasisPoints / 10_000,
            methodologyVersion: row.methodologyVersion,
            generatedAt: row.generatedAt.toISOString(),
          })),
          goals: goalRows.map((row) => ({
            goalId: row.goalId,
            playerId: row.playerId,
            category: row.category,
            direction: row.direction,
            targetValue: row.targetBasisPoints / 100,
            windowMatches: row.windowMatches,
            status: row.status,
            createdAt: row.createdAt.toISOString(),
          })),
          weeklySummaries: weeklyRows.map((row) => ({
            summaryId: row.summaryId,
            playerId: row.playerId,
            status: row.status,
            periodStart: row.periodStart.toISOString(),
            periodEnd: row.periodEnd.toISOString(),
            payload: row.payload,
            methodologyVersion: row.methodologyVersion,
          })),
        },
      };
    },

    async getExportDownload(userId, requestId, now = new Date()) {
      const [record] = await db
        .select({
          requestId: accountPrivacyRequests.publicId,
          objectKey: accountPrivacyRequests.exportObjectKey,
          expiresAt: accountPrivacyRequests.exportExpiresAt,
          contentSha256: accountPrivacyRequests.exportContentSha256,
          byteLength: accountPrivacyRequests.exportByteLength,
          keyVersion: accountPrivacyRequests.exportKeyVersion,
        })
        .from(accountPrivacyRequests)
        .where(
          and(
            eq(accountPrivacyRequests.userId, userId),
            eq(accountPrivacyRequests.publicId, requestId),
            eq(accountPrivacyRequests.requestType, "export"),
            eq(accountPrivacyRequests.status, "completed"),
            isNotNull(accountPrivacyRequests.exportObjectKey),
            gt(accountPrivacyRequests.exportExpiresAt, now),
          ),
        )
        .limit(1);
      if (
        !record?.objectKey ||
        !record.expiresAt ||
        !record.contentSha256 ||
        !record.byteLength ||
        !record.keyVersion
      ) {
        return null;
      }
      return {
        requestId: record.requestId,
        objectKey: record.objectKey,
        expiresAt: record.expiresAt,
        contentSha256: record.contentSha256,
        byteLength: record.byteLength,
        keyVersion: record.keyVersion,
      } as AccountExportDownloadRecord;
    },

    async listExpiredExports(now = new Date(), limit = 25) {
      assertLimit(limit);
      const rows = await db
        .select({
          requestId: accountPrivacyRequests.publicId,
          objectKey: accountPrivacyRequests.exportObjectKey,
        })
        .from(accountPrivacyRequests)
        .where(
          and(
            eq(accountPrivacyRequests.requestType, "export"),
            isNotNull(accountPrivacyRequests.exportObjectKey),
            lte(accountPrivacyRequests.exportExpiresAt, now),
          ),
        )
        .orderBy(asc(accountPrivacyRequests.exportExpiresAt))
        .limit(limit);
      return rows.flatMap((row) =>
        row.objectKey
          ? [{ requestId: row.requestId, objectKey: row.objectKey }]
          : [],
      );
    },

    async markExportDeleted(requestId, objectKey, now = new Date()) {
      await db
        .update(accountPrivacyRequests)
        .set({
          exportObjectKey: null,
          exportExpiresAt: null,
          exportDeletedAt: now,
          status: "expired",
          updatedAt: now,
        })
        .where(
          and(
            eq(accountPrivacyRequests.publicId, requestId),
            eq(accountPrivacyRequests.requestType, "export"),
            eq(accountPrivacyRequests.exportObjectKey, objectKey),
            lte(accountPrivacyRequests.exportExpiresAt, now),
          ),
        );
    },

    async prepareAccountPurge(request) {
      if (request.requestType !== "delete") {
        throw new Error("Only deletion claims can prepare an account purge.");
      }
      const [privacyRequest] = await db
        .select({ id: accountPrivacyRequests.id })
        .from(accountPrivacyRequests)
        .where(
          and(
            eq(accountPrivacyRequests.publicId, request.requestId),
            eq(accountPrivacyRequests.userId, request.userId),
            eq(accountPrivacyRequests.requestType, "delete"),
            eq(accountPrivacyRequests.status, "processing"),
          ),
        )
        .limit(1);
      if (!privacyRequest) throw new AccountPrivacyDataNotFoundError();
      const rows = await db
        .select({ objectKey: accountPrivacyRequests.exportObjectKey })
        .from(accountPrivacyRequests)
        .where(
          and(
            eq(accountPrivacyRequests.userId, request.userId),
            eq(accountPrivacyRequests.requestType, "export"),
            isNotNull(accountPrivacyRequests.exportObjectKey),
          ),
        );
      return {
        objectKeys: rows.flatMap((row) =>
          row.objectKey ? [row.objectKey] : [],
        ),
      };
    },

    async commitAccountPurge(request, now = new Date()) {
      if (request.requestType !== "delete") {
        throw new Error("Only deletion claims can commit an account purge.");
      }
      return db.transaction(async (tx) => {
        const [account] = await tx
          .select({ email: applicationUsers.email })
          .from(applicationUsers)
          .where(eq(applicationUsers.id, request.userId))
          .limit(1);
        if (!account) throw new AccountPrivacyDataNotFoundError();
        const ownedAccounts = await tx
          .select({
            id: riotAccounts.id,
            publicId: riotAccounts.publicId,
            puuidLookupHash: riotAccounts.puuidLookupHash,
          })
          .from(userRiotAccountLinks)
          .innerJoin(
            riotAccounts,
            eq(userRiotAccountLinks.riotAccountId, riotAccounts.id),
          )
          .where(
            and(
              eq(userRiotAccountLinks.userId, request.userId),
              eq(userRiotAccountLinks.relationship, "owned"),
              eq(userRiotAccountLinks.evidenceType, "rso"),
            ),
          );
        const artifactRows = await tx
          .select({ objectKey: accountPrivacyRequests.exportObjectKey })
          .from(accountPrivacyRequests)
          .where(
            and(
              eq(accountPrivacyRequests.userId, request.userId),
              eq(accountPrivacyRequests.requestType, "export"),
              isNotNull(accountPrivacyRequests.exportObjectKey),
            ),
          );
        const explanationRows = await tx
          .select({ publicId: aiExplanations.publicId })
          .from(aiExplanations)
          .where(eq(aiExplanations.userId, request.userId));

        for (const owned of ownedAccounts) {
          await tx
            .insert(suppressionTombstones)
            .values({
              subjectTokenHash: digest(
                `riot-account-suppression-v1:${owned.puuidLookupHash}`,
              ),
              reasonClass: "verified_account_deletion",
              createdAt: now,
            })
            .onConflictDoNothing({
              target: suppressionTombstones.subjectTokenHash,
            });
          await tx
            .insert(jobRuns)
            .values({
              queue: "maintenance",
              jobType: "privacy.projection-rebuild",
              idempotencyKey: digest(
                `privacy-projection-rebuild-v1:${request.requestId}:${owned.publicId}`,
              ),
              trigger: "account_deletion",
              priority: 25,
              subjectRef: owned.publicId,
              methodVersion: "privacy-projection-rebuild-v1",
              queuedAt: now,
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoNothing({ target: jobRuns.idempotencyKey });
        }

        if (explanationRows.length > 0) {
          await tx
            .update(jobRuns)
            .set({
              status: "cancelled",
              leaseExpiresAt: null,
              leaseTokenHash: null,
              dispatchLeaseExpiresAt: null,
              dispatchTokenHash: null,
              finishedAt: now,
              updatedAt: now,
            })
            .where(
              and(
                eq(jobRuns.jobType, "ai.explanation.generate"),
                inArray(
                  jobRuns.subjectRef,
                  explanationRows.map(({ publicId }) => publicId),
                ),
                inArray(jobRuns.status, ["queued", "running"]),
              ),
            );
          await tx
            .delete(aiExplanations)
            .where(eq(aiExplanations.userId, request.userId));
        }
        await tx
          .delete(analysisReports)
          .where(eq(analysisReports.userId, request.userId));
        await tx
          .delete(improvementGoals)
          .where(eq(improvementGoals.userId, request.userId));
        await tx
          .delete(weeklySummaries)
          .where(eq(weeklySummaries.userId, request.userId));

        if (ownedAccounts.length > 0) {
          await tx.delete(riotAccounts).where(
            inArray(
              riotAccounts.id,
              ownedAccounts.map(({ id }) => id),
            ),
          );
        }
        await tx
          .delete(authIdentities)
          .where(eq(authIdentities.userId, request.userId));
        await tx
          .delete(authSessions)
          .where(eq(authSessions.userId, request.userId));
        await tx
          .delete(roleGrants)
          .where(eq(roleGrants.userId, request.userId));
        await tx
          .delete(userPreferences)
          .where(eq(userPreferences.userId, request.userId));
        await tx
          .delete(savedMatchups)
          .where(eq(savedMatchups.userId, request.userId));
        await tx
          .delete(applicationDevices)
          .where(eq(applicationDevices.userId, request.userId));
        await tx
          .delete(userRiotAccountLinks)
          .where(eq(userRiotAccountLinks.userId, request.userId));
        await tx
          .delete(authVerificationTokens)
          .where(eq(authVerificationTokens.identifier, account.email));
        if (artifactRows.length > 0) {
          await tx
            .update(accountPrivacyRequests)
            .set({
              exportObjectKey: null,
              exportExpiresAt: null,
              exportDeletedAt: now,
              status: "expired",
              updatedAt: now,
            })
            .where(
              and(
                eq(accountPrivacyRequests.userId, request.userId),
                eq(accountPrivacyRequests.requestType, "export"),
                isNotNull(accountPrivacyRequests.exportObjectKey),
              ),
            );
        }
        await tx
          .update(applicationUsers)
          .set({
            name: null,
            email: `deleted-${request.userId.replaceAll("-", "")}@invalid.summonstats`,
            emailVerified: null,
            image: null,
            locale: "en",
            timezone: "UTC",
            lifecycleState: "deletion_requested",
            updatedAt: now,
          })
          .where(eq(applicationUsers.id, request.userId));
        await tx
          .insert(auditLogs)
          .values({
            actorType: "system",
            action: "account.privacy.deletion.purged",
            targetType: "account_privacy_request",
            targetRef: request.requestId,
            operationKey: digest(
              `account-privacy-purge-audit-v1:${request.requestId}`,
            ),
            metadata: {
              ownedRiotAccounts: ownedAccounts.length,
              exportArtifacts: artifactRows.length,
              rebuildJobs: ownedAccounts.length,
            },
            createdAt: now,
          })
          .onConflictDoNothing({ target: auditLogs.operationKey });
        return {
          ownedRiotAccounts: ownedAccounts.length,
          exportArtifacts: artifactRows.length,
          rebuildJobs: ownedAccounts.length,
        };
      });
    },
  };
}
