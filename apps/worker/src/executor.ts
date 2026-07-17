import { createHash } from "node:crypto";

import type { WorkerQueueName } from "./job-policy";

export interface JobClaim {
  queue: WorkerQueueName;
  jobType: string;
  idempotencyKey: string;
  methodVersion: string;
  attempt: number;
  maxAttempts: number;
}

export interface SafeJobFailure {
  code:
    | "worker_task_failed"
    | "riot_key_rejected"
    | "riot_player_not_found"
    | "riot_rate_limited"
    | "riot_upstream_unavailable"
    | "riot_request_failed";
  fingerprint: string;
}

export interface JobExecutionStore {
  claim(input: JobClaim): Promise<"claimed" | "duplicate">;
  markSucceeded(idempotencyKey: string): Promise<void>;
  markFailed(idempotencyKey: string, failure: SafeJobFailure): Promise<void>;
  moveToDeadLetter(
    idempotencyKey: string,
    failure: SafeJobFailure,
  ): Promise<void>;
}

export type JobExecutionResult<Result> =
  { state: "duplicate" } | { state: "succeeded"; result: Result };

function safeFailure(error: unknown): SafeJobFailure {
  const errorClass = error instanceof Error ? error.name : typeof error;
  const status =
    error instanceof Error &&
    error.name === "RiotHttpError" &&
    typeof (error as Error & { status?: unknown }).status === "number"
      ? (error as Error & { status: number }).status
      : null;
  const code: SafeJobFailure["code"] =
    status === 401 || status === 403
      ? "riot_key_rejected"
      : status === 404
        ? "riot_player_not_found"
        : status === 429
          ? "riot_rate_limited"
          : status === 408 || (status !== null && status >= 500)
            ? "riot_upstream_unavailable"
            : status !== null
              ? "riot_request_failed"
              : errorClass === "RiotBudgetExceededError"
                ? "riot_rate_limited"
                : errorClass === "RiotBudgetUnavailableError"
                  ? "riot_upstream_unavailable"
                  : "worker_task_failed";
  return {
    code,
    fingerprint: createHash("sha256").update(errorClass).digest("hex"),
  };
}

export async function executeIdempotentJob<Result>(
  claim: JobClaim,
  store: JobExecutionStore,
  task: () => Promise<Result>,
): Promise<JobExecutionResult<Result>> {
  if (claim.attempt < 1 || claim.maxAttempts < claim.attempt) {
    throw new Error("Job attempt must be within the configured attempt range.");
  }

  if ((await store.claim(claim)) === "duplicate") {
    return { state: "duplicate" };
  }

  try {
    const result = await task();
    await store.markSucceeded(claim.idempotencyKey);
    return { state: "succeeded", result };
  } catch (error) {
    const failure = safeFailure(error);
    await store.markFailed(claim.idempotencyKey, failure);

    if (claim.attempt === claim.maxAttempts) {
      await store.moveToDeadLetter(claim.idempotencyKey, failure);
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error("Worker task failed with a non-Error value.");
  }
}
