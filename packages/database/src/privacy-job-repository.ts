import { createHash, randomBytes } from "node:crypto";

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
  sql,
} from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  accountPrivacyRequests,
  applicationUsers,
  deadLetters,
  jobRuns,
} from "./schema";

export interface AccountPrivacyJobClaim {
  jobRunId: string;
  requestId: string;
  userId: string;
  requestType: "export" | "delete";
  attempt: number;
  maxAttempts: number;
  leaseToken: string;
}

export interface AccountExportArtifactRecord {
  objectKey: string;
  expiresAt: Date;
  contentSha256: string;
  byteLength: number;
  keyVersion: number;
}

export interface AccountPrivacyJobFailure {
  safeErrorCode: "account_privacy_task_failed";
  errorFingerprint: string;
}

export type AccountPrivacyJobClaimResult =
  | { state: "claimed"; request: AccountPrivacyJobClaim }
  | { state: "completed" }
  | { state: "busy" }
  | { state: "terminal" };

export type AccountPrivacyJobFailureResult =
  { state: "retry_scheduled"; availableAt: Date } | { state: "dead_lettered" };

export interface AccountPrivacyJobRepository {
  claim(
    requestId: string,
    options?: { now?: Date; leaseSeconds?: number; deliveryId?: string },
  ): Promise<AccountPrivacyJobClaimResult>;
  completeExport(
    request: AccountPrivacyJobClaim,
    artifact: AccountExportArtifactRecord,
    now?: Date,
  ): Promise<void>;
  completeDeletion(request: AccountPrivacyJobClaim, now?: Date): Promise<void>;
  extendLease(
    request: AccountPrivacyJobClaim,
    options?: { now?: Date; leaseSeconds?: number },
  ): Promise<Date>;
  markFailed(
    request: AccountPrivacyJobClaim,
    failure: AccountPrivacyJobFailure,
    now?: Date,
  ): Promise<AccountPrivacyJobFailureResult>;
}

export class AccountPrivacyJobNotFoundError extends Error {
  constructor() {
    super("Account privacy job was not found.");
    this.name = "AccountPrivacyJobNotFoundError";
  }
}

export class AccountPrivacyJobLeaseLostError extends Error {
  constructor() {
    super("Account privacy job lease is no longer valid.");
    this.name = "AccountPrivacyJobLeaseLostError";
  }
}

function assertRequestId(requestId: string) {
  if (!/^prq_[A-Za-z0-9_-]{8,64}$/.test(requestId)) {
    throw new Error("Account privacy job requires an opaque request ID.");
  }
}

function leaseTokenHash(leaseToken: string) {
  return createHash("sha256")
    .update(`account-privacy-lease-v1:${leaseToken}`)
    .digest("hex");
}

function newLeaseToken() {
  return randomBytes(32).toString("base64url");
}

function assertLeaseSeconds(leaseSeconds: number) {
  if (
    !Number.isInteger(leaseSeconds) ||
    leaseSeconds < 5 ||
    leaseSeconds > 900
  ) {
    throw new Error("Privacy job lease must be between 5 and 900 seconds.");
  }
}

function assertArtifact(artifact: AccountExportArtifactRecord, now: Date) {
  if (
    !/^[A-Za-z0-9][A-Za-z0-9/_.-]{0,511}$/.test(artifact.objectKey) ||
    artifact.objectKey.includes("..") ||
    artifact.expiresAt.getTime() <= now.getTime() ||
    !/^[a-f0-9]{64}$/.test(artifact.contentSha256) ||
    !Number.isInteger(artifact.byteLength) ||
    artifact.byteLength < 1 ||
    artifact.byteLength > 50_000_000 ||
    !Number.isInteger(artifact.keyVersion) ||
    artifact.keyVersion < 1
  ) {
    throw new Error("Account export artifact metadata is invalid.");
  }
}

function assertFailure(failure: AccountPrivacyJobFailure) {
  if (!/^[a-f0-9]{64}$/.test(failure.errorFingerprint)) {
    throw new Error("Account privacy failure fingerprint is invalid.");
  }
}

function retryAtFor(request: AccountPrivacyJobClaim, now: Date) {
  const delayMs = Math.min(60_000, 1_000 * 2 ** (request.attempt - 1));
  return new Date(now.getTime() + delayMs);
}

export function createAccountPrivacyJobRepository(
  db: SummonStatsDatabase,
): AccountPrivacyJobRepository {
  function activeLeaseWhere(request: AccountPrivacyJobClaim, now: Date) {
    return and(
      eq(jobRuns.id, request.jobRunId),
      eq(jobRuns.status, "running"),
      eq(jobRuns.leaseTokenHash, leaseTokenHash(request.leaseToken)),
      gt(jobRuns.leaseExpiresAt, now),
    );
  }

  return {
    async claim(requestId, options = {}) {
      assertRequestId(requestId);
      const now = options.now ?? new Date();
      const leaseSeconds = options.leaseSeconds ?? 300;
      assertLeaseSeconds(leaseSeconds);
      if (
        options.deliveryId !== undefined &&
        !/^[a-f0-9]{64}$/.test(options.deliveryId)
      ) {
        throw new Error("Privacy job delivery ID is invalid.");
      }

      return db.transaction(async (tx) => {
        const [privacyRequest] = await tx
          .select({
            userId: accountPrivacyRequests.userId,
            requestType: accountPrivacyRequests.requestType,
            status: accountPrivacyRequests.status,
          })
          .from(accountPrivacyRequests)
          .where(eq(accountPrivacyRequests.publicId, requestId))
          .limit(1);
        if (!privacyRequest) throw new AccountPrivacyJobNotFoundError();
        if (privacyRequest.status === "completed") {
          return { state: "completed" as const };
        }
        if (
          privacyRequest.status === "expired" ||
          privacyRequest.status === "failed"
        ) {
          return { state: "terminal" as const };
        }

        const expectedJobType = `account.${privacyRequest.requestType}`;
        const [job] = await tx
          .select()
          .from(jobRuns)
          .where(
            and(
              eq(jobRuns.queue, "maintenance"),
              eq(jobRuns.jobType, expectedJobType),
              eq(jobRuns.subjectRef, requestId),
            ),
          )
          .limit(1);
        if (!job) throw new AccountPrivacyJobNotFoundError();
        const deliveredBeforeAck =
          !job.dispatchedAt &&
          options.deliveryId === job.idempotencyKey &&
          job.dispatchLeaseExpiresAt !== null &&
          job.dispatchLeaseExpiresAt.getTime() > now.getTime();
        if (!job.dispatchedAt && !deliveredBeforeAck) {
          return { state: "busy" as const };
        }
        if (job.status === "succeeded") {
          return { state: "completed" as const };
        }
        if (
          job.status === "dead_lettered" ||
          job.status === "cancelled" ||
          job.attempt >= job.maxAttempts
        ) {
          return { state: "terminal" as const };
        }
        if (
          job.status === "running" &&
          job.leaseExpiresAt &&
          job.leaseExpiresAt.getTime() > now.getTime()
        ) {
          return { state: "busy" as const };
        }

        const leaseToken = newLeaseToken();
        const leaseExpiresAt = new Date(now.getTime() + leaseSeconds * 1_000);
        const [claimed] = await tx
          .update(jobRuns)
          .set({
            attempt: sql`${jobRuns.attempt} + 1`,
            status: "running",
            startedAt: now,
            finishedAt: null,
            leaseExpiresAt,
            leaseTokenHash: leaseTokenHash(leaseToken),
            dispatchedAt: deliveredBeforeAck ? now : job.dispatchedAt,
            bullJobId: deliveredBeforeAck
              ? `ss-${job.idempotencyKey}`
              : job.bullJobId,
            dispatchLeaseExpiresAt: deliveredBeforeAck
              ? null
              : job.dispatchLeaseExpiresAt,
            dispatchTokenHash: deliveredBeforeAck
              ? null
              : job.dispatchTokenHash,
            safeErrorCode: null,
            errorFingerprint: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(jobRuns.id, job.id),
              deliveredBeforeAck
                ? and(
                    isNull(jobRuns.dispatchedAt),
                    eq(jobRuns.idempotencyKey, options.deliveryId!),
                    gt(jobRuns.dispatchLeaseExpiresAt, now),
                  )
                : isNotNull(jobRuns.dispatchedAt),
              lte(jobRuns.availableAt, now),
              lt(jobRuns.attempt, jobRuns.maxAttempts),
              or(
                inArray(jobRuns.status, ["queued", "failed"]),
                and(
                  eq(jobRuns.status, "running"),
                  lte(jobRuns.leaseExpiresAt, now),
                ),
              ),
            ),
          )
          .returning({
            attempt: jobRuns.attempt,
            maxAttempts: jobRuns.maxAttempts,
          });
        if (!claimed) return { state: "busy" as const };

        await tx
          .update(accountPrivacyRequests)
          .set({ status: "processing", safeErrorCode: null, updatedAt: now })
          .where(eq(accountPrivacyRequests.publicId, requestId));

        return {
          state: "claimed" as const,
          request: {
            jobRunId: job.id,
            requestId,
            userId: privacyRequest.userId,
            requestType: privacyRequest.requestType,
            attempt: claimed.attempt,
            maxAttempts: claimed.maxAttempts,
            leaseToken,
          },
        };
      });
    },

    async completeExport(request, artifact, now = new Date()) {
      if (request.requestType !== "export") {
        throw new Error("Only export claims can complete an export artifact.");
      }
      assertArtifact(artifact, now);
      await db.transaction(async (tx) => {
        const [completedJob] = await tx
          .update(jobRuns)
          .set({
            status: "succeeded",
            leaseExpiresAt: null,
            leaseTokenHash: null,
            finishedAt: now,
            updatedAt: now,
          })
          .where(activeLeaseWhere(request, now))
          .returning({ id: jobRuns.id });
        if (!completedJob) throw new AccountPrivacyJobLeaseLostError();

        const [completedRequest] = await tx
          .update(accountPrivacyRequests)
          .set({
            status: "completed",
            exportObjectKey: artifact.objectKey,
            exportExpiresAt: artifact.expiresAt,
            exportContentSha256: artifact.contentSha256,
            exportByteLength: artifact.byteLength,
            exportKeyVersion: artifact.keyVersion,
            exportDeletedAt: null,
            safeErrorCode: null,
            completedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(accountPrivacyRequests.publicId, request.requestId),
              eq(accountPrivacyRequests.userId, request.userId),
              eq(accountPrivacyRequests.requestType, "export"),
              eq(accountPrivacyRequests.status, "processing"),
            ),
          )
          .returning({ id: accountPrivacyRequests.id });
        if (!completedRequest) throw new AccountPrivacyJobLeaseLostError();
      });
    },

    async extendLease(request, options = {}) {
      const now = options.now ?? new Date();
      const leaseSeconds = options.leaseSeconds ?? 300;
      assertLeaseSeconds(leaseSeconds);
      const leaseExpiresAt = new Date(now.getTime() + leaseSeconds * 1_000);
      const [extended] = await db
        .update(jobRuns)
        .set({ leaseExpiresAt, updatedAt: now })
        .where(activeLeaseWhere(request, now))
        .returning({ leaseExpiresAt: jobRuns.leaseExpiresAt });
      if (!extended?.leaseExpiresAt) {
        throw new AccountPrivacyJobLeaseLostError();
      }
      return extended.leaseExpiresAt;
    },

    async completeDeletion(request, now = new Date()) {
      if (request.requestType !== "delete") {
        throw new Error("Only deletion claims can complete account deletion.");
      }
      await db.transaction(async (tx) => {
        const [completedJob] = await tx
          .update(jobRuns)
          .set({
            status: "succeeded",
            leaseExpiresAt: null,
            leaseTokenHash: null,
            finishedAt: now,
            updatedAt: now,
          })
          .where(activeLeaseWhere(request, now))
          .returning({ id: jobRuns.id });
        if (!completedJob) throw new AccountPrivacyJobLeaseLostError();

        const [completedRequest] = await tx
          .update(accountPrivacyRequests)
          .set({
            status: "completed",
            safeErrorCode: null,
            completedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(accountPrivacyRequests.publicId, request.requestId),
              eq(accountPrivacyRequests.userId, request.userId),
              eq(accountPrivacyRequests.requestType, "delete"),
              eq(accountPrivacyRequests.status, "processing"),
            ),
          )
          .returning({ id: accountPrivacyRequests.id });
        if (!completedRequest) throw new AccountPrivacyJobLeaseLostError();

        const [deletedUser] = await tx
          .update(applicationUsers)
          .set({ lifecycleState: "deleted", deletedAt: now, updatedAt: now })
          .where(eq(applicationUsers.id, request.userId))
          .returning({ id: applicationUsers.id });
        if (!deletedUser) throw new AccountPrivacyJobNotFoundError();
      });
    },

    async markFailed(request, failure, now = new Date()) {
      assertFailure(failure);
      const terminal = request.attempt >= request.maxAttempts;
      const availableAt = retryAtFor(request, now);

      return db.transaction(async (tx) => {
        const [failedJob] = await tx
          .update(jobRuns)
          .set({
            status: terminal ? "dead_lettered" : "failed",
            safeErrorCode: failure.safeErrorCode,
            errorFingerprint: failure.errorFingerprint,
            availableAt: terminal ? now : availableAt,
            leaseExpiresAt: null,
            leaseTokenHash: null,
            finishedAt: terminal ? now : null,
            updatedAt: now,
          })
          .where(activeLeaseWhere(request, now))
          .returning({ id: jobRuns.id });
        if (!failedJob) throw new AccountPrivacyJobLeaseLostError();

        await tx
          .update(accountPrivacyRequests)
          .set({
            status: terminal ? "failed" : "requested",
            safeErrorCode: failure.safeErrorCode,
            updatedAt: now,
          })
          .where(
            and(
              eq(accountPrivacyRequests.publicId, request.requestId),
              eq(accountPrivacyRequests.userId, request.userId),
            ),
          );

        if (terminal) {
          await tx
            .insert(deadLetters)
            .values({
              jobRunId: request.jobRunId,
              terminalCategory: "account_privacy_exhausted",
              attempts: request.attempt,
              safeErrorCode: failure.safeErrorCode,
              errorFingerprint: failure.errorFingerprint,
              createdAt: now,
            })
            .onConflictDoNothing({ target: deadLetters.jobRunId });
          return { state: "dead_lettered" as const };
        }

        return { state: "retry_scheduled" as const, availableAt };
      });
    },
  };
}
