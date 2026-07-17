import { createHash } from "node:crypto";

import type {
  AccountPrivacyDispatchClaim,
  AccountPrivacyDispatchFailure,
  AccountPrivacyDispatchRepository,
} from "@summonstats/database";

import type {
  EnqueuedJobReference,
  EnqueuePreparedJobInput,
} from "./queue-registry";

export interface AccountPrivacyDispatchPublisher {
  enqueuePrepared<Data extends Record<string, unknown>>(
    input: EnqueuePreparedJobInput<Data>,
  ): Promise<EnqueuedJobReference>;
}

export interface AccountPrivacyDispatchBatchResult {
  claimed: number;
  dispatched: number;
  retryScheduled: number;
  deadLettered: number;
}

function safeFailure(error: unknown): AccountPrivacyDispatchFailure {
  const errorClass = error instanceof Error ? error.name : typeof error;
  return {
    safeErrorCode: "account_privacy_dispatch_failed",
    errorFingerprint: createHash("sha256").update(errorClass).digest("hex"),
  };
}

function preparedInput(claim: AccountPrivacyDispatchClaim) {
  return {
    queue: "maintenance" as const,
    jobType: claim.jobType,
    idempotencyKey: claim.idempotencyKey,
    methodVersion: claim.methodVersion,
    data: { requestId: claim.requestId },
    priority: claim.priority,
    deliveryAttempts: 25,
  };
}

export async function dispatchAccountPrivacyBatch(
  repository: AccountPrivacyDispatchRepository,
  publisher: AccountPrivacyDispatchPublisher,
  limit = 25,
): Promise<AccountPrivacyDispatchBatchResult> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Privacy dispatch batch limit must be from 1 to 100.");
  }

  const result: AccountPrivacyDispatchBatchResult = {
    claimed: 0,
    dispatched: 0,
    retryScheduled: 0,
    deadLettered: 0,
  };
  for (let index = 0; index < limit; index += 1) {
    const claim = await repository.claimNext();
    if (!claim) break;
    result.claimed += 1;

    let publication: EnqueuedJobReference;
    try {
      publication = await publisher.enqueuePrepared(preparedInput(claim));
      if (
        publication.queue !== "maintenance" ||
        publication.idempotencyKey !== claim.idempotencyKey ||
        publication.jobId !== `ss-${claim.idempotencyKey}`
      ) {
        throw new Error(
          "Privacy dispatch publisher returned invalid evidence.",
        );
      }
    } catch (error) {
      const failure = await repository.markFailed(claim, safeFailure(error));
      if (failure.state === "dead_lettered") result.deadLettered += 1;
      else result.retryScheduled += 1;
      continue;
    }

    await repository.markDispatched(claim, publication.jobId);
    result.dispatched += 1;
  }
  return result;
}
