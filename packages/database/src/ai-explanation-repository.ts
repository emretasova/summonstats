import { createHash, randomBytes } from "node:crypto";

import {
  AI_PROMPT_VERSION,
  AI_RESPONSE_SCHEMA_VERSION,
  buildCanonicalExplanationRequest,
  stableJson,
  type CanonicalExplanationRequest,
  type CoachingExplanationOutcome,
} from "@summonstats/ai";
import type {
  AiExplanation,
  AiExplanationRequestAccepted,
  CreateAiExplanationRequest,
} from "@summonstats/contracts";
import {
  and,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
} from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  aiExplanations,
  analysisReports,
  applicationUsers,
  auditLogs,
  jobRuns,
  riotAccounts,
  structuredFindings,
  type StoredAiExplanationPayload,
  userRiotAccountLinks,
} from "./schema";

export const AI_PROVIDER_POLICY_VERSION = "ai-provider-policy-v1.0.0";
export const AI_EXPLANATION_JOB_VERSION = "ai-explanation-job-v1.0.0";

export interface ClaimedAiExplanation {
  explanationId: string;
  leaseToken: string;
  subjectHash: string;
  request: CanonicalExplanationRequest;
}

export interface AiExplanationRepository {
  requestExplanation(
    userId: string,
    request: CreateAiExplanationRequest,
    now?: Date,
  ): Promise<AiExplanationRequestAccepted>;
  claimExplanation(
    explanationId: string,
    now?: Date,
    leaseDurationMs?: number,
  ): Promise<ClaimedAiExplanation | null>;
  completeExplanation(
    explanationId: string,
    leaseToken: string,
    outcome: CoachingExplanationOutcome,
    now?: Date,
  ): Promise<void>;
  failExplanation(
    explanationId: string,
    leaseToken: string,
    safeErrorCode: string,
    now?: Date,
    retryDelayMs?: number,
  ): Promise<"queued" | "failed">;
}

export class AiExplanationOwnershipRequiredError extends Error {
  constructor() {
    super("Verified Riot ownership is required for AI explanations.");
    this.name = "AiExplanationOwnershipRequiredError";
  }
}

export class AiExplanationSourceNotFoundError extends Error {
  constructor(readonly resource: "report" | "finding") {
    super(`AI explanation ${resource} was not found.`);
    this.name = "AiExplanationSourceNotFoundError";
  }
}

export class AiExplanationLeaseLostError extends Error {
  constructor() {
    super("AI explanation lease is missing, expired, or fenced.");
    this.name = "AiExplanationLeaseLostError";
  }
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function assertExplanationId(value: string) {
  if (!/^aix_[A-Za-z0-9_-]{8,64}$/.test(value)) {
    throw new TypeError("explanationId must be an opaque AI explanation ID");
  }
}

function assertLeaseToken(value: string) {
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(value)) {
    throw new TypeError("leaseToken is invalid");
  }
}

function canonicalRequestFromFindings(input: {
  reportId: string;
  locale: "en" | "tr";
  detail: "concise" | "standard";
  tone: "direct" | "supportive";
  rows: Array<typeof structuredFindings.$inferSelect>;
}) {
  const findings = input.rows.map((finding) => ({
    findingId: finding.publicId,
    category: finding.category,
    severity: finding.severity,
    confidence: finding.confidenceBasisPoints / 10_000,
    evidence: finding.evidence,
    limitations: finding.limitations,
    ...(finding.suggestedActionKey
      ? { suggestedActionId: finding.suggestedActionKey }
      : {}),
  }));
  const actionIds = [
    ...new Set(
      findings.flatMap((finding) =>
        finding.suggestedActionId ? [finding.suggestedActionId] : [],
      ),
    ),
  ];
  return buildCanonicalExplanationRequest({
    reportId: input.reportId,
    locale: input.locale,
    detail: input.detail,
    tone: input.tone,
    findings,
    actions: actionIds.map((actionId) => ({
      actionId,
      label:
        input.locale === "tr"
          ? "Sağlanan odak kanıtını gözden geçir"
          : "Review the supplied focus evidence",
      findingIds: findings
        .filter((finding) => finding.suggestedActionId === actionId)
        .map((finding) => finding.findingId),
    })),
  });
}

export function mapStoredAiExplanation(
  row: typeof aiExplanations.$inferSelect,
  reportId: string,
): AiExplanation {
  const base = {
    explanationId: row.publicId,
    reportId,
    visibility: "private" as const,
    locale: row.locale,
    detail: row.detail as "concise" | "standard",
    tone: row.tone as "direct" | "supportive",
    sourceFindingIds: row.sourceFindingIds,
    promptVersion: row.promptVersion,
    responseSchemaVersion: "ai-explanation-response-v1" as const,
    requestedAt: row.requestedAt.toISOString(),
  };
  if (row.status === "pending") return { ...base, state: "queued" };
  if (row.status === "processing") return { ...base, state: "processing" };
  if (row.status === "failed") {
    return {
      ...base,
      state: "failed",
      safeErrorCode: row.safeErrorCode ?? "generation_failed",
    };
  }
  const output = {
    summary: row.payload?.summary ?? "",
    blocks: row.payload?.blocks ?? [],
    limitations: row.payload?.limitations ?? [],
    generatedAt: row.generatedAt?.toISOString() ?? row.updatedAt.toISOString(),
  };
  if (row.status === "fallback") {
    return {
      ...base,
      state: "fallback",
      mode: "fallback",
      fallbackReason: (row.fallbackReason ?? "provider_error") as
        | "provider_unavailable"
        | "provider_timeout"
        | "provider_error"
        | "invalid_response"
        | "cost_denied",
      output,
    };
  }
  return { ...base, state: "generated", mode: "provider", output };
}

export function createAiExplanationRepository(
  db: SummonStatsDatabase,
): AiExplanationRepository {
  return {
    async requestExplanation(userId, request, now = new Date()) {
      return db.transaction(async (tx) => {
        const [report] = await tx
          .select({
            id: analysisReports.id,
            publicId: analysisReports.publicId,
            riotAccountId: analysisReports.riotAccountId,
          })
          .from(analysisReports)
          .innerJoin(
            applicationUsers,
            eq(analysisReports.userId, applicationUsers.id),
          )
          .innerJoin(
            riotAccounts,
            eq(analysisReports.riotAccountId, riotAccounts.id),
          )
          .innerJoin(
            userRiotAccountLinks,
            and(
              eq(userRiotAccountLinks.userId, analysisReports.userId),
              eq(
                userRiotAccountLinks.riotAccountId,
                analysisReports.riotAccountId,
              ),
            ),
          )
          .where(
            and(
              eq(analysisReports.userId, userId),
              eq(analysisReports.publicId, request.reportId),
              eq(analysisReports.status, "completed"),
              eq(applicationUsers.lifecycleState, "active"),
              eq(riotAccounts.lifecycleState, "active"),
              eq(userRiotAccountLinks.relationship, "owned"),
              eq(userRiotAccountLinks.evidenceType, "rso"),
              isNotNull(userRiotAccountLinks.verifiedAt),
              isNull(userRiotAccountLinks.revokedAt),
            ),
          )
          .limit(1);
        if (!report) {
          const [knownReport] = await tx
            .select({ id: analysisReports.id })
            .from(analysisReports)
            .where(
              and(
                eq(analysisReports.userId, userId),
                eq(analysisReports.publicId, request.reportId),
              ),
            )
            .limit(1);
          if (knownReport) throw new AiExplanationOwnershipRequiredError();
          throw new AiExplanationSourceNotFoundError("report");
        }
        const findingRows = await tx
          .select()
          .from(structuredFindings)
          .where(
            and(
              eq(structuredFindings.reportId, report.id),
              inArray(structuredFindings.publicId, request.findingIds),
            ),
          );
        if (
          findingRows.length !== request.findingIds.length ||
          findingRows.some((finding) => finding.confidenceBasisPoints < 6_000)
        ) {
          throw new AiExplanationSourceNotFoundError("finding");
        }
        const orderedFindings = request.findingIds.map((findingId) => {
          const finding = findingRows.find((row) => row.publicId === findingId);
          if (!finding) throw new AiExplanationSourceNotFoundError("finding");
          return finding;
        });
        const canonicalRequest = canonicalRequestFromFindings({
          reportId: report.publicId,
          locale: request.locale,
          detail: request.detail,
          tone: request.tone,
          rows: orderedFindings,
        });
        const inputHash = digest(stableJson(canonicalRequest));
        const [inserted] = await tx
          .insert(aiExplanations)
          .values({
            reportId: report.id,
            userId,
            riotAccountId: report.riotAccountId,
            locale: request.locale,
            detail: request.detail,
            tone: request.tone,
            sourceFindingIds: [...request.findingIds],
            inputHash,
            promptVersion: AI_PROMPT_VERSION,
            providerPolicyVersion: AI_PROVIDER_POLICY_VERSION,
            responseSchemaVersion: AI_RESPONSE_SCHEMA_VERSION,
            availableAt: now,
            requestedAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({
            target: [
              aiExplanations.userId,
              aiExplanations.riotAccountId,
              aiExplanations.inputHash,
              aiExplanations.promptVersion,
              aiExplanations.providerPolicyVersion,
            ],
          })
          .returning();
        const [explanation] = inserted
          ? [inserted]
          : await tx
              .select()
              .from(aiExplanations)
              .where(
                and(
                  eq(aiExplanations.userId, userId),
                  eq(aiExplanations.riotAccountId, report.riotAccountId),
                  eq(aiExplanations.inputHash, inputHash),
                  eq(aiExplanations.promptVersion, AI_PROMPT_VERSION),
                  eq(
                    aiExplanations.providerPolicyVersion,
                    AI_PROVIDER_POLICY_VERSION,
                  ),
                ),
              )
              .limit(1);
        if (!explanation) {
          throw new Error("AI explanation insert did not return a row.");
        }
        if (inserted) {
          await tx
            .insert(jobRuns)
            .values({
              queue: "analytics",
              jobType: "ai.explanation.generate",
              idempotencyKey: digest(
                `${AI_EXPLANATION_JOB_VERSION}:${explanation.publicId}`,
              ),
              trigger: "owner_request",
              priority: 70,
              subjectRef: explanation.publicId,
              methodVersion: AI_EXPLANATION_JOB_VERSION,
              queuedAt: now,
              availableAt: now,
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoNothing({ target: jobRuns.idempotencyKey });
        }
        await tx
          .insert(auditLogs)
          .values({
            actorType: "application_user",
            actorRef: digest(`ai-audit-actor-v1:${userId}`),
            action: "ai_explanation.requested",
            targetType: "ai_explanation",
            targetRef: explanation.publicId,
            operationKey: digest(
              `ai-explanation-request-v1:${userId}:${inputHash}`,
            ),
            metadata: {
              locale: request.locale,
              findingCount: request.findingIds.length,
              reused: !inserted,
            },
            createdAt: now,
          })
          .onConflictDoNothing({ target: auditLogs.operationKey });
        return {
          explanationId: explanation.publicId,
          state:
            explanation.status === "generated" ||
            explanation.status === "fallback"
              ? "ready"
              : explanation.status === "failed"
                ? "failed"
                : "queued",
          reused: !inserted,
        };
      });
    },

    async claimExplanation(
      explanationId,
      now = new Date(),
      leaseDurationMs = 60_000,
    ) {
      assertExplanationId(explanationId);
      if (
        !Number.isInteger(leaseDurationMs) ||
        leaseDurationMs < 5_000 ||
        leaseDurationMs > 300_000
      ) {
        throw new RangeError("leaseDurationMs must be between 5s and 5m");
      }
      return db.transaction(async (tx) => {
        const [candidate] = await tx
          .select({
            explanation: aiExplanations,
            reportPublicId: analysisReports.publicId,
            ownerPublicId: applicationUsers.publicId,
          })
          .from(aiExplanations)
          .innerJoin(
            analysisReports,
            eq(aiExplanations.reportId, analysisReports.id),
          )
          .innerJoin(
            applicationUsers,
            eq(aiExplanations.userId, applicationUsers.id),
          )
          .innerJoin(
            riotAccounts,
            eq(aiExplanations.riotAccountId, riotAccounts.id),
          )
          .innerJoin(
            userRiotAccountLinks,
            and(
              eq(userRiotAccountLinks.userId, aiExplanations.userId),
              eq(
                userRiotAccountLinks.riotAccountId,
                aiExplanations.riotAccountId,
              ),
            ),
          )
          .where(
            and(
              eq(aiExplanations.publicId, explanationId),
              eq(applicationUsers.lifecycleState, "active"),
              eq(riotAccounts.lifecycleState, "active"),
              eq(userRiotAccountLinks.relationship, "owned"),
              eq(userRiotAccountLinks.evidenceType, "rso"),
              isNotNull(userRiotAccountLinks.verifiedAt),
              isNull(userRiotAccountLinks.revokedAt),
            ),
          )
          .limit(1);
        if (!candidate) return null;
        const leaseToken = randomBytes(32).toString("base64url");
        const leaseExpiresAt = new Date(now.getTime() + leaseDurationMs);
        const [claimed] = await tx
          .update(aiExplanations)
          .set({
            status: "processing",
            attempt: candidate.explanation.attempt + 1,
            leaseExpiresAt,
            leaseTokenHash: digest(leaseToken),
            updatedAt: now,
          })
          .where(
            and(
              eq(aiExplanations.id, candidate.explanation.id),
              lt(aiExplanations.attempt, aiExplanations.maxAttempts),
              or(
                and(
                  eq(aiExplanations.status, "pending"),
                  lte(aiExplanations.availableAt, now),
                ),
                and(
                  eq(aiExplanations.status, "processing"),
                  lte(aiExplanations.leaseExpiresAt, now),
                ),
              ),
            ),
          )
          .returning();
        if (!claimed) return null;
        const rows = await tx
          .select()
          .from(structuredFindings)
          .where(
            and(
              eq(structuredFindings.reportId, candidate.explanation.reportId),
              inArray(
                structuredFindings.publicId,
                candidate.explanation.sourceFindingIds,
              ),
            ),
          );
        if (rows.length !== candidate.explanation.sourceFindingIds.length) {
          throw new AiExplanationSourceNotFoundError("finding");
        }
        const orderedRows = candidate.explanation.sourceFindingIds.map(
          (findingId) => {
            const finding = rows.find((row) => row.publicId === findingId);
            if (!finding) throw new AiExplanationSourceNotFoundError("finding");
            return finding;
          },
        );
        const request = canonicalRequestFromFindings({
          reportId: candidate.reportPublicId,
          locale: claimed.locale,
          detail: claimed.detail as "concise" | "standard",
          tone: claimed.tone as "direct" | "supportive",
          rows: orderedRows,
        });
        const requestHash = digest(stableJson(request));
        if (requestHash !== claimed.inputHash) {
          throw new Error("AI explanation source hash changed unexpectedly.");
        }
        return {
          explanationId: claimed.publicId,
          leaseToken,
          subjectHash: digest(
            `ai-budget-subject-v1:${candidate.ownerPublicId}`,
          ),
          request,
        };
      });
    },

    async completeExplanation(
      explanationId,
      leaseToken,
      outcome,
      now = new Date(),
    ) {
      assertExplanationId(explanationId);
      assertLeaseToken(leaseToken);
      const payload: StoredAiExplanationPayload = {
        summary: outcome.document.summary,
        blocks: outcome.document.blocks.map((block) => ({ ...block })),
        limitations: [...outcome.document.limitations],
      };
      await db.transaction(async (tx) => {
        const [completed] = await tx
          .update(aiExplanations)
          .set({
            status: outcome.mode === "provider" ? "generated" : "fallback",
            cacheKey: outcome.cacheKey,
            payload,
            fallbackReason: outcome.fallbackReason,
            safeErrorCode: null,
            providerId: outcome.document.providerId,
            modelId: outcome.document.modelId,
            inputTokens: outcome.usage.inputTokens,
            outputTokens: outcome.usage.outputTokens,
            costMicros: outcome.usage.costMicros,
            leaseExpiresAt: null,
            leaseTokenHash: null,
            generatedAt: new Date(outcome.document.generatedAt),
            updatedAt: now,
          })
          .where(
            and(
              eq(aiExplanations.publicId, explanationId),
              eq(aiExplanations.status, "processing"),
              eq(aiExplanations.inputHash, outcome.inputHash),
              eq(aiExplanations.leaseTokenHash, digest(leaseToken)),
              gt(aiExplanations.leaseExpiresAt, now),
            ),
          )
          .returning({ publicId: aiExplanations.publicId });
        if (!completed) throw new AiExplanationLeaseLostError();
        await tx
          .insert(auditLogs)
          .values({
            actorType: "system",
            action: "ai_explanation.completed",
            targetType: "ai_explanation",
            targetRef: explanationId,
            operationKey: digest(
              `ai-explanation-complete-v1:${explanationId}:${outcome.cacheKey}`,
            ),
            metadata: {
              mode: outcome.mode,
              costMicros: outcome.usage.costMicros,
              delivery: outcome.delivery,
            },
            createdAt: now,
          })
          .onConflictDoNothing({ target: auditLogs.operationKey });
      });
    },

    async failExplanation(
      explanationId,
      leaseToken,
      safeErrorCode,
      now = new Date(),
      retryDelayMs = 30_000,
    ) {
      assertExplanationId(explanationId);
      assertLeaseToken(leaseToken);
      if (!/^[a-z][a-z0-9_]{2,63}$/.test(safeErrorCode)) {
        throw new TypeError("safeErrorCode is invalid");
      }
      return db.transaction(async (tx) => {
        const [row] = await tx
          .select({
            id: aiExplanations.id,
            attempt: aiExplanations.attempt,
            maxAttempts: aiExplanations.maxAttempts,
          })
          .from(aiExplanations)
          .where(
            and(
              eq(aiExplanations.publicId, explanationId),
              eq(aiExplanations.status, "processing"),
              eq(aiExplanations.leaseTokenHash, digest(leaseToken)),
              gt(aiExplanations.leaseExpiresAt, now),
            ),
          )
          .limit(1);
        if (!row) throw new AiExplanationLeaseLostError();
        const terminal = row.attempt >= row.maxAttempts;
        await tx
          .update(aiExplanations)
          .set({
            status: terminal ? "failed" : "pending",
            safeErrorCode: terminal ? safeErrorCode : null,
            availableAt: terminal
              ? now
              : new Date(now.getTime() + retryDelayMs),
            leaseExpiresAt: null,
            leaseTokenHash: null,
            updatedAt: now,
          })
          .where(eq(aiExplanations.id, row.id));
        return terminal ? "failed" : "queued";
      });
    },
  };
}
