import { createHash } from "node:crypto";

import { and, eq, inArray, isNull } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  accountPrivacyRequests,
  applicationUsers,
  auditLogs,
  deadLetters,
  jobRuns,
  roleGrants,
} from "./schema";

export interface AccountPrivacyDeadLetterReplayResult {
  deadLetterId: string;
  replayJobRunId: string;
  requestId: string;
}

export interface AccountPrivacyDeadLetterRepository {
  replay(input: {
    deadLetterId: string;
    actorUserId: string;
    reason: "operator_retry_after_fix";
    now?: Date;
  }): Promise<AccountPrivacyDeadLetterReplayResult>;
}

export class AccountPrivacyDeadLetterForbiddenError extends Error {
  constructor() {
    super("Account privacy dead-letter replay is forbidden.");
    this.name = "AccountPrivacyDeadLetterForbiddenError";
  }
}

export class AccountPrivacyDeadLetterNotFoundError extends Error {
  constructor() {
    super("Account privacy dead letter was not found.");
    this.name = "AccountPrivacyDeadLetterNotFoundError";
  }
}

export class AccountPrivacyDeadLetterAlreadyResolvedError extends Error {
  constructor() {
    super("Account privacy dead letter is already resolved.");
    this.name = "AccountPrivacyDeadLetterAlreadyResolvedError";
  }
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function createAccountPrivacyDeadLetterRepository(
  db: SummonStatsDatabase,
): AccountPrivacyDeadLetterRepository {
  return {
    async replay(input) {
      if (!/^dlq_[A-Za-z0-9_-]{8,64}$/.test(input.deadLetterId)) {
        throw new AccountPrivacyDeadLetterNotFoundError();
      }
      const now = input.now ?? new Date();
      return db.transaction(async (tx) => {
        const [authorized] = await tx
          .select({
            id: applicationUsers.id,
            publicId: applicationUsers.publicId,
          })
          .from(applicationUsers)
          .innerJoin(roleGrants, eq(roleGrants.userId, applicationUsers.id))
          .where(
            and(
              eq(applicationUsers.id, input.actorUserId),
              eq(applicationUsers.lifecycleState, "active"),
              eq(roleGrants.role, "admin"),
              isNull(roleGrants.revokedAt),
            ),
          )
          .limit(1);
        if (!authorized) throw new AccountPrivacyDeadLetterForbiddenError();

        const [record] = await tx
          .select({
            deadLetterId: deadLetters.id,
            deadLetterPublicId: deadLetters.publicId,
            resolved: deadLetters.resolved,
            queue: jobRuns.queue,
            jobType: jobRuns.jobType,
            trigger: jobRuns.trigger,
            priority: jobRuns.priority,
            subjectRef: jobRuns.subjectRef,
            sourceWindowStart: jobRuns.sourceWindowStart,
            sourceWindowEnd: jobRuns.sourceWindowEnd,
            methodVersion: jobRuns.methodVersion,
            sourceBudgetKey: jobRuns.sourceBudgetKey,
            maxAttempts: jobRuns.maxAttempts,
            dispatchMaxAttempts: jobRuns.dispatchMaxAttempts,
          })
          .from(deadLetters)
          .innerJoin(jobRuns, eq(deadLetters.jobRunId, jobRuns.id))
          .where(
            and(
              eq(deadLetters.publicId, input.deadLetterId),
              inArray(jobRuns.jobType, ["account.export", "account.delete"]),
            ),
          )
          .limit(1);
        if (!record?.subjectRef) {
          throw new AccountPrivacyDeadLetterNotFoundError();
        }
        if (record.resolved) {
          throw new AccountPrivacyDeadLetterAlreadyResolvedError();
        }
        const [privacySubject] = await tx
          .select({ lifecycleState: applicationUsers.lifecycleState })
          .from(accountPrivacyRequests)
          .innerJoin(
            applicationUsers,
            eq(accountPrivacyRequests.userId, applicationUsers.id),
          )
          .where(
            and(
              eq(accountPrivacyRequests.publicId, record.subjectRef),
              eq(accountPrivacyRequests.status, "failed"),
            ),
          )
          .limit(1);
        if (
          !privacySubject ||
          privacySubject.lifecycleState === "deleted" ||
          (record.jobType === "account.export" &&
            privacySubject.lifecycleState !== "active")
        ) {
          throw new AccountPrivacyDeadLetterNotFoundError();
        }

        const replayKey = digest(
          `account-privacy-dlq-replay-v1:${record.deadLetterPublicId}`,
        );
        const [replayJob] = await tx
          .insert(jobRuns)
          .values({
            queue: record.queue,
            jobType: record.jobType,
            idempotencyKey: replayKey,
            trigger: "dlq_replay",
            priority: record.priority,
            subjectRef: record.subjectRef,
            sourceWindowStart: record.sourceWindowStart,
            sourceWindowEnd: record.sourceWindowEnd,
            methodVersion: record.methodVersion,
            sourceBudgetKey: record.sourceBudgetKey,
            maxAttempts: record.maxAttempts,
            dispatchMaxAttempts: record.dispatchMaxAttempts,
            queuedAt: now,
            availableAt: now,
            dispatchAvailableAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: jobRuns.idempotencyKey })
          .returning({ id: jobRuns.id });
        if (!replayJob) {
          throw new AccountPrivacyDeadLetterAlreadyResolvedError();
        }

        const [resolved] = await tx
          .update(deadLetters)
          .set({
            resolved: true,
            resolvedAt: now,
            replayJobRunId: replayJob.id,
          })
          .where(
            and(
              eq(deadLetters.id, record.deadLetterId),
              eq(deadLetters.resolved, false),
            ),
          )
          .returning({ id: deadLetters.id });
        if (!resolved) {
          throw new AccountPrivacyDeadLetterAlreadyResolvedError();
        }

        await tx
          .update(accountPrivacyRequests)
          .set({ status: "requested", safeErrorCode: null, updatedAt: now })
          .where(eq(accountPrivacyRequests.publicId, record.subjectRef));
        await tx.insert(auditLogs).values({
          actorType: "application_user",
          actorRef: authorized.publicId,
          action: "account.privacy.dead_letter.replayed",
          targetType: "dead_letter",
          targetRef: record.deadLetterPublicId,
          operationKey: digest(
            `account-privacy-dlq-replay-audit-v1:${record.deadLetterPublicId}`,
          ),
          metadata: { reason: input.reason, replayJobRunId: replayJob.id },
          createdAt: now,
        });
        return {
          deadLetterId: record.deadLetterPublicId,
          replayJobRunId: replayJob.id,
          requestId: record.subjectRef,
        };
      });
    },
  };
}
