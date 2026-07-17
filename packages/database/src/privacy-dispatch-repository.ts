import { createHash, randomBytes } from "node:crypto";

import {
  and,
  asc,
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
import { accountPrivacyRequests, deadLetters, jobRuns } from "./schema";

export interface AccountPrivacyDispatchClaim {
  jobRunId: string;
  requestId: string;
  requestType: "export" | "delete";
  jobType: "account.export" | "account.delete";
  idempotencyKey: string;
  methodVersion: string;
  priority: number;
  attempt: number;
  maxAttempts: number;
  dispatchToken: string;
}

export interface AccountPrivacyDispatchFailure {
  safeErrorCode: "account_privacy_dispatch_failed";
  errorFingerprint: string;
}

export type AccountPrivacyDispatchFailureResult =
  { state: "retry_scheduled"; availableAt: Date } | { state: "dead_lettered" };

export interface AccountPrivacyDispatchRepository {
  claimNext(options?: {
    now?: Date;
    leaseSeconds?: number;
  }): Promise<AccountPrivacyDispatchClaim | null>;
  markDispatched(
    claim: AccountPrivacyDispatchClaim,
    bullJobId: string,
    now?: Date,
  ): Promise<void>;
  markFailed(
    claim: AccountPrivacyDispatchClaim,
    failure: AccountPrivacyDispatchFailure,
    now?: Date,
  ): Promise<AccountPrivacyDispatchFailureResult>;
}

export class AccountPrivacyDispatchLeaseLostError extends Error {
  constructor() {
    super("Account privacy dispatch lease is no longer valid.");
    this.name = "AccountPrivacyDispatchLeaseLostError";
  }
}

function dispatchTokenHash(dispatchToken: string) {
  return createHash("sha256")
    .update(`account-privacy-dispatch-v1:${dispatchToken}`)
    .digest("hex");
}

function newDispatchToken() {
  return randomBytes(32).toString("base64url");
}

function assertLeaseSeconds(leaseSeconds: number) {
  if (
    !Number.isInteger(leaseSeconds) ||
    leaseSeconds < 5 ||
    leaseSeconds > 300
  ) {
    throw new Error(
      "Privacy dispatch lease must be between 5 and 300 seconds.",
    );
  }
}

function assertFailure(failure: AccountPrivacyDispatchFailure) {
  if (!/^[a-f0-9]{64}$/.test(failure.errorFingerprint)) {
    throw new Error("Account privacy dispatch fingerprint is invalid.");
  }
}

function retryAtFor(claim: AccountPrivacyDispatchClaim, now: Date) {
  const delayMs = Math.min(60_000, 1_000 * 2 ** (claim.attempt - 1));
  return new Date(now.getTime() + delayMs);
}

export function createAccountPrivacyDispatchRepository(
  db: SummonStatsDatabase,
): AccountPrivacyDispatchRepository {
  function activeDispatchWhere(claim: AccountPrivacyDispatchClaim, now: Date) {
    return and(
      eq(jobRuns.id, claim.jobRunId),
      isNull(jobRuns.dispatchedAt),
      eq(jobRuns.dispatchTokenHash, dispatchTokenHash(claim.dispatchToken)),
      gt(jobRuns.dispatchLeaseExpiresAt, now),
    );
  }

  return {
    async claimNext(options = {}) {
      const now = options.now ?? new Date();
      const leaseSeconds = options.leaseSeconds ?? 30;
      assertLeaseSeconds(leaseSeconds);

      return db.transaction(async (tx) => {
        const [candidate] = await tx
          .select({
            id: jobRuns.id,
            subjectRef: jobRuns.subjectRef,
            jobType: jobRuns.jobType,
            idempotencyKey: jobRuns.idempotencyKey,
            methodVersion: jobRuns.methodVersion,
            priority: jobRuns.priority,
          })
          .from(jobRuns)
          .where(
            and(
              eq(jobRuns.queue, "maintenance"),
              inArray(jobRuns.jobType, ["account.export", "account.delete"]),
              eq(jobRuns.status, "queued"),
              isNull(jobRuns.dispatchedAt),
              lte(jobRuns.dispatchAvailableAt, now),
              lt(jobRuns.dispatchAttempt, jobRuns.dispatchMaxAttempts),
              or(
                isNull(jobRuns.dispatchLeaseExpiresAt),
                lte(jobRuns.dispatchLeaseExpiresAt, now),
              ),
            ),
          )
          .orderBy(asc(jobRuns.dispatchAvailableAt), asc(jobRuns.queuedAt))
          .limit(1);
        if (!candidate) return null;
        if (
          !candidate.subjectRef ||
          !/^prq_[A-Za-z0-9_-]{8,64}$/.test(candidate.subjectRef) ||
          (candidate.jobType !== "account.export" &&
            candidate.jobType !== "account.delete")
        ) {
          throw new Error("Privacy dispatch candidate is malformed.");
        }

        const dispatchToken = newDispatchToken();
        const dispatchLeaseExpiresAt = new Date(
          now.getTime() + leaseSeconds * 1_000,
        );
        const [claimed] = await tx
          .update(jobRuns)
          .set({
            dispatchAttempt: sql`${jobRuns.dispatchAttempt} + 1`,
            dispatchLeaseExpiresAt,
            dispatchTokenHash: dispatchTokenHash(dispatchToken),
            dispatchSafeErrorCode: null,
            dispatchErrorFingerprint: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(jobRuns.id, candidate.id),
              eq(jobRuns.status, "queued"),
              isNull(jobRuns.dispatchedAt),
              lte(jobRuns.dispatchAvailableAt, now),
              lt(jobRuns.dispatchAttempt, jobRuns.dispatchMaxAttempts),
              or(
                isNull(jobRuns.dispatchLeaseExpiresAt),
                lte(jobRuns.dispatchLeaseExpiresAt, now),
              ),
            ),
          )
          .returning({
            attempt: jobRuns.dispatchAttempt,
            maxAttempts: jobRuns.dispatchMaxAttempts,
          });
        if (!claimed) return null;

        return {
          jobRunId: candidate.id,
          requestId: candidate.subjectRef,
          requestType:
            candidate.jobType === "account.export" ? "export" : "delete",
          jobType: candidate.jobType,
          idempotencyKey: candidate.idempotencyKey,
          methodVersion: candidate.methodVersion,
          priority: candidate.priority,
          attempt: claimed.attempt,
          maxAttempts: claimed.maxAttempts,
          dispatchToken,
        };
      });
    },

    async markDispatched(claim, bullJobId, now = new Date()) {
      const expectedJobId = `ss-${claim.idempotencyKey}`;
      if (bullJobId !== expectedJobId || bullJobId.length > 128) {
        throw new Error(
          "BullMQ privacy job ID does not match durable identity.",
        );
      }
      const [dispatched] = await db
        .update(jobRuns)
        .set({
          dispatchedAt: now,
          bullJobId,
          dispatchLeaseExpiresAt: null,
          dispatchTokenHash: null,
          dispatchSafeErrorCode: null,
          dispatchErrorFingerprint: null,
          updatedAt: now,
        })
        .where(activeDispatchWhere(claim, now))
        .returning({ id: jobRuns.id });
      if (dispatched) return;

      const [alreadyAcknowledged] = await db
        .select({ id: jobRuns.id })
        .from(jobRuns)
        .where(
          and(
            eq(jobRuns.id, claim.jobRunId),
            eq(jobRuns.bullJobId, bullJobId),
            isNotNull(jobRuns.dispatchedAt),
          ),
        )
        .limit(1);
      if (!alreadyAcknowledged) {
        throw new AccountPrivacyDispatchLeaseLostError();
      }
    },

    async markFailed(claim, failure, now = new Date()) {
      assertFailure(failure);
      const terminal = claim.attempt >= claim.maxAttempts;
      const availableAt = retryAtFor(claim, now);

      return db.transaction(async (tx) => {
        const [failed] = await tx
          .update(jobRuns)
          .set({
            status: terminal ? "dead_lettered" : "queued",
            dispatchAvailableAt: terminal ? now : availableAt,
            dispatchLeaseExpiresAt: null,
            dispatchTokenHash: null,
            dispatchSafeErrorCode: failure.safeErrorCode,
            dispatchErrorFingerprint: failure.errorFingerprint,
            safeErrorCode: terminal ? failure.safeErrorCode : null,
            errorFingerprint: terminal ? failure.errorFingerprint : null,
            finishedAt: terminal ? now : null,
            updatedAt: now,
          })
          .where(activeDispatchWhere(claim, now))
          .returning({ id: jobRuns.id });
        if (!failed) throw new AccountPrivacyDispatchLeaseLostError();

        if (terminal) {
          await tx
            .update(accountPrivacyRequests)
            .set({
              status: "failed",
              safeErrorCode: failure.safeErrorCode,
              updatedAt: now,
            })
            .where(eq(accountPrivacyRequests.publicId, claim.requestId));
          await tx
            .insert(deadLetters)
            .values({
              jobRunId: claim.jobRunId,
              terminalCategory: "account_privacy_dispatch_exhausted",
              attempts: claim.attempt,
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
