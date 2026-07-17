import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt, inArray, lte, or } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import { deadLetters, jobRuns, type jobQueues } from "./schema";

type JobQueue = (typeof jobQueues)[number];

export interface PreparedJobInput {
  queue: JobQueue;
  jobType: string;
  idempotencyKey: string;
  trigger: "interactive" | "background" | "operator";
  priority: number;
  subjectRef?: string;
  methodVersion: string;
  maxAttempts?: number;
}

export interface DurableJobClaim {
  queue: JobQueue;
  jobType: string;
  idempotencyKey: string;
  methodVersion: string;
  attempt: number;
  maxAttempts: number;
}

export interface SafeDurableJobFailure {
  code: "worker_task_failed";
  fingerprint: string;
}

export interface JobExecutionRepository {
  prepare(input: PreparedJobInput): Promise<{
    statusId: string;
    idempotencyKey: string;
    state: "queued" | "existing";
  }>;
  claim(input: DurableJobClaim): Promise<"claimed" | "duplicate">;
  attachResource(idempotencyKey: string, resourceId: string): Promise<void>;
  markSucceeded(idempotencyKey: string): Promise<void>;
  markFailed(
    idempotencyKey: string,
    failure: SafeDurableJobFailure,
  ): Promise<void>;
  moveToDeadLetter(
    idempotencyKey: string,
    failure: SafeDurableJobFailure,
  ): Promise<void>;
}

export class JobExecutionLeaseLostError extends Error {
  constructor() {
    super("Durable job execution lease is no longer valid.");
    this.name = "JobExecutionLeaseLostError";
  }
}

function assertHash(value: string, name: string) {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${name} must be a SHA-256 hex value.`);
  }
}

function assertPrepared(input: PreparedJobInput) {
  assertHash(input.idempotencyKey, "Job idempotency key");
  if (
    !/^[a-z][a-z0-9_.-]{2,95}$/.test(input.jobType) ||
    !/^[a-z][a-z0-9_.-]{2,63}$/.test(input.methodVersion) ||
    !Number.isInteger(input.priority) ||
    input.priority < 1 ||
    input.priority > 100 ||
    (input.subjectRef !== undefined &&
      (input.subjectRef.length < 1 || input.subjectRef.length > 128)) ||
    !Number.isInteger(input.maxAttempts ?? 5) ||
    (input.maxAttempts ?? 5) < 1 ||
    (input.maxAttempts ?? 5) > 50
  ) {
    throw new Error("Prepared durable job metadata is invalid.");
  }
}

function assertClaim(input: DurableJobClaim) {
  assertHash(input.idempotencyKey, "Job idempotency key");
  if (
    !Number.isInteger(input.attempt) ||
    input.attempt < 1 ||
    !Number.isInteger(input.maxAttempts) ||
    input.maxAttempts < input.attempt
  ) {
    throw new Error("Durable job attempt metadata is invalid.");
  }
}

function leaseHash(token: string) {
  return createHash("sha256")
    .update(`job-execution-lease-v1:${token}`)
    .digest("hex");
}

export function createJobExecutionRepository(
  db: SummonStatsDatabase,
  options: {
    now?: () => Date;
    leaseSeconds?: number;
    tokenSource?: () => string;
  } = {},
): JobExecutionRepository {
  const now = options.now ?? (() => new Date());
  const leaseSeconds = options.leaseSeconds ?? 300;
  if (
    !Number.isInteger(leaseSeconds) ||
    leaseSeconds < 5 ||
    leaseSeconds > 900
  ) {
    throw new Error("Durable job lease must be between 5 and 900 seconds.");
  }
  const tokenSource =
    options.tokenSource ?? (() => randomBytes(32).toString("base64url"));
  const activeTokens = new Map<string, string>();

  async function activeJob(idempotencyKey: string) {
    const token = activeTokens.get(idempotencyKey);
    if (!token) throw new JobExecutionLeaseLostError();
    const current = now();
    const [job] = await db
      .select({
        id: jobRuns.id,
        attempt: jobRuns.attempt,
        maxAttempts: jobRuns.maxAttempts,
      })
      .from(jobRuns)
      .where(
        and(
          eq(jobRuns.idempotencyKey, idempotencyKey),
          eq(jobRuns.status, "running"),
          eq(jobRuns.leaseTokenHash, leaseHash(token)),
          gt(jobRuns.leaseExpiresAt, current),
        ),
      )
      .limit(1);
    if (!job) {
      activeTokens.delete(idempotencyKey);
      throw new JobExecutionLeaseLostError();
    }
    return { ...job, current };
  }

  return {
    async prepare(input) {
      assertPrepared(input);
      const [created] = await db
        .insert(jobRuns)
        .values({
          queue: input.queue,
          jobType: input.jobType,
          idempotencyKey: input.idempotencyKey,
          trigger: input.trigger,
          priority: input.priority,
          subjectRef: input.subjectRef,
          methodVersion: input.methodVersion,
          maxAttempts: input.maxAttempts ?? 5,
        })
        .onConflictDoNothing({ target: jobRuns.idempotencyKey })
        .returning({ publicId: jobRuns.publicId });
      const [record] = await db
        .select({
          publicId: jobRuns.publicId,
          queue: jobRuns.queue,
          jobType: jobRuns.jobType,
          methodVersion: jobRuns.methodVersion,
          maxAttempts: jobRuns.maxAttempts,
        })
        .from(jobRuns)
        .where(eq(jobRuns.idempotencyKey, input.idempotencyKey))
        .limit(1);
      if (!record) throw new Error("Durable job preparation failed.");
      if (
        !created &&
        (record.queue !== input.queue ||
          record.jobType !== input.jobType ||
          record.methodVersion !== input.methodVersion ||
          record.maxAttempts !== (input.maxAttempts ?? 5))
      ) {
        throw new Error("Job idempotency collision detected.");
      }
      return {
        statusId: record.publicId,
        idempotencyKey: input.idempotencyKey,
        state: created ? "queued" : "existing",
      };
    },

    async claim(input) {
      assertClaim(input);
      const current = now();
      const [job] = await db
        .select()
        .from(jobRuns)
        .where(eq(jobRuns.idempotencyKey, input.idempotencyKey))
        .limit(1);
      if (!job) throw new Error("Durable job was not prepared.");
      if (
        job.queue !== input.queue ||
        job.jobType !== input.jobType ||
        job.methodVersion !== input.methodVersion ||
        job.maxAttempts !== input.maxAttempts
      ) {
        throw new Error("Durable job delivery metadata does not match.");
      }
      if (
        job.status === "succeeded" ||
        job.status === "dead_lettered" ||
        job.status === "cancelled" ||
        job.attempt >= job.maxAttempts ||
        (job.status === "running" &&
          job.leaseExpiresAt !== null &&
          job.leaseExpiresAt.getTime() > current.getTime()) ||
        ((job.status === "queued" || job.status === "failed") &&
          job.availableAt.getTime() > current.getTime())
      ) {
        return "duplicate";
      }
      const nextAttempt =
        job.status === "running"
          ? Math.max(job.attempt, input.attempt)
          : Math.max(job.attempt + 1, input.attempt);
      if (nextAttempt > job.maxAttempts) return "duplicate";
      const token = tokenSource();
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
        throw new Error("Durable job token source returned an invalid token.");
      }
      const leaseExpiresAt = new Date(current.getTime() + leaseSeconds * 1_000);
      const [claimed] = await db
        .update(jobRuns)
        .set({
          attempt: nextAttempt,
          status: "running",
          startedAt: current,
          finishedAt: null,
          leaseExpiresAt,
          leaseTokenHash: leaseHash(token),
          safeErrorCode: null,
          errorFingerprint: null,
          updatedAt: current,
        })
        .where(
          and(
            eq(jobRuns.id, job.id),
            or(
              and(
                inArray(jobRuns.status, ["queued", "failed"]),
                lte(jobRuns.availableAt, current),
              ),
              and(
                eq(jobRuns.status, "running"),
                lte(jobRuns.leaseExpiresAt, current),
              ),
            ),
          ),
        )
        .returning({ id: jobRuns.id });
      if (!claimed) return "duplicate";
      activeTokens.set(input.idempotencyKey, token);
      return "claimed";
    },

    async markSucceeded(idempotencyKey) {
      assertHash(idempotencyKey, "Job idempotency key");
      const job = await activeJob(idempotencyKey);
      const [updated] = await db
        .update(jobRuns)
        .set({
          status: "succeeded",
          finishedAt: job.current,
          leaseExpiresAt: null,
          leaseTokenHash: null,
          updatedAt: job.current,
        })
        .where(eq(jobRuns.id, job.id))
        .returning({ id: jobRuns.id });
      activeTokens.delete(idempotencyKey);
      if (!updated) throw new JobExecutionLeaseLostError();
    },

    async attachResource(idempotencyKey, resourceId) {
      assertHash(idempotencyKey, "Job idempotency key");
      if (!/^ply_[A-Za-z0-9_-]{8,64}$/.test(resourceId)) {
        throw new Error("Durable job resource must be an opaque player ID.");
      }
      const job = await activeJob(idempotencyKey);
      const [updated] = await db
        .update(jobRuns)
        .set({ subjectRef: resourceId, updatedAt: job.current })
        .where(eq(jobRuns.id, job.id))
        .returning({ id: jobRuns.id });
      if (!updated) throw new JobExecutionLeaseLostError();
    },

    async markFailed(idempotencyKey, failure) {
      assertHash(idempotencyKey, "Job idempotency key");
      assertHash(failure.fingerprint, "Job failure fingerprint");
      const job = await activeJob(idempotencyKey);
      const delayMs = Math.min(60_000, 1_000 * 2 ** (job.attempt - 1));
      const [updated] = await db
        .update(jobRuns)
        .set({
          status: "failed",
          safeErrorCode: failure.code,
          errorFingerprint: failure.fingerprint,
          availableAt: new Date(job.current.getTime() + delayMs),
          finishedAt: job.current,
          leaseExpiresAt: null,
          leaseTokenHash: null,
          updatedAt: job.current,
        })
        .where(eq(jobRuns.id, job.id))
        .returning({ id: jobRuns.id });
      if (job.attempt < job.maxAttempts) activeTokens.delete(idempotencyKey);
      if (!updated) throw new JobExecutionLeaseLostError();
    },

    async moveToDeadLetter(idempotencyKey, failure) {
      assertHash(idempotencyKey, "Job idempotency key");
      assertHash(failure.fingerprint, "Job failure fingerprint");
      if (!activeTokens.has(idempotencyKey)) {
        throw new JobExecutionLeaseLostError();
      }
      const current = now();
      await db.transaction(async (tx) => {
        const [job] = await tx
          .select({
            id: jobRuns.id,
            attempt: jobRuns.attempt,
            maxAttempts: jobRuns.maxAttempts,
            status: jobRuns.status,
            safeErrorCode: jobRuns.safeErrorCode,
            errorFingerprint: jobRuns.errorFingerprint,
          })
          .from(jobRuns)
          .where(eq(jobRuns.idempotencyKey, idempotencyKey))
          .limit(1);
        if (
          !job ||
          job.status !== "failed" ||
          job.attempt < job.maxAttempts ||
          job.safeErrorCode !== failure.code ||
          job.errorFingerprint !== failure.fingerprint
        ) {
          throw new JobExecutionLeaseLostError();
        }
        await tx
          .update(jobRuns)
          .set({
            status: "dead_lettered",
            finishedAt: current,
            updatedAt: current,
          })
          .where(eq(jobRuns.id, job.id));
        await tx
          .insert(deadLetters)
          .values({
            jobRunId: job.id,
            terminalCategory: "worker_attempts_exhausted",
            attempts: job.attempt,
            safeErrorCode: failure.code,
            errorFingerprint: failure.fingerprint,
          })
          .onConflictDoNothing({ target: deadLetters.jobRunId });
      });
      activeTokens.delete(idempotencyKey);
    },
  };
}
