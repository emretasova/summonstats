import { createHash } from "node:crypto";
import { channel } from "node:diagnostics_channel";

import {
  AccountRateLimitExceededError,
  AccountRateLimitUnavailableError,
  type AccountMutationOperation,
  type AccountMutationRateLimiter,
} from "./account-boundaries.js";

export interface AccountRateLimitStore {
  consume(input: {
    key: string;
    limit: number;
    windowSeconds: number;
  }): Promise<{ allowed: boolean; retryAfterSeconds: number }>;
}

export interface AccountRateLimitEvent {
  version: 1;
  operation: AccountMutationOperation;
  scope: "global" | "operation";
  outcome: "allowed" | "exceeded" | "unavailable";
  retryAfterSeconds?: number;
}

export type AccountRateLimitEventRecorder = (
  event: AccountRateLimitEvent,
) => void;

const accountRateLimitChannel = channel(
  "summonstats.account-mutation-rate-limit.v1",
);

export const publishAccountRateLimitEvent: AccountRateLimitEventRecorder = (
  event,
) => {
  accountRateLimitChannel.publish(event);
};

const operationPolicies: Record<
  AccountMutationOperation,
  { limit: number; windowSeconds: number }
> = {
  "preferences.update": { limit: 20, windowSeconds: 60 },
  "privacy.request": { limit: 3, windowSeconds: 3_600 },
  "player.save": { limit: 30, windowSeconds: 60 },
  "player.remove": { limit: 30, windowSeconds: 60 },
  "matchup.save": { limit: 30, windowSeconds: 60 },
  "matchup.remove": { limit: 30, windowSeconds: 60 },
  "device.revoke": { limit: 20, windowSeconds: 3_600 },
  "analysis.goal.create": { limit: 10, windowSeconds: 3_600 },
  "analysis.goal.update": { limit: 30, windowSeconds: 3_600 },
  "analysis.explanation.create": { limit: 5, windowSeconds: 86_400 },
  "privacy.dlq_replay": { limit: 5, windowSeconds: 3_600 },
};

function accountRateLimitSubject(userId: string) {
  return createHash("sha256")
    .update(`account-rate-limit-v1:${userId}`)
    .digest("hex");
}

export function createStoredAccountMutationRateLimiter(
  store: AccountRateLimitStore,
  recordEvent: AccountRateLimitEventRecorder = publishAccountRateLimitEvent,
): AccountMutationRateLimiter {
  function recordSafely(event: AccountRateLimitEvent) {
    try {
      recordEvent(event);
    } catch {
      // Observability must never alter authorization or budget behavior.
    }
  }

  return {
    async consume({ userId, operation }) {
      const subject = accountRateLimitSubject(userId);
      const policy = operationPolicies[operation];
      for (const budget of [
        {
          scope: "global" as const,
          input: {
            key: `account:${subject}:global`,
            limit: 60,
            windowSeconds: 60,
          },
        },
        {
          scope: "operation" as const,
          input: {
            key: `account:${subject}:${operation}`,
            ...policy,
          },
        },
      ]) {
        let result: Awaited<ReturnType<AccountRateLimitStore["consume"]>>;
        try {
          result = await store.consume(budget.input);
        } catch {
          recordSafely({
            version: 1,
            operation,
            scope: budget.scope,
            outcome: "unavailable",
          });
          throw new AccountRateLimitUnavailableError();
        }

        if (
          typeof result.allowed !== "boolean" ||
          !Number.isFinite(result.retryAfterSeconds) ||
          result.retryAfterSeconds < 0
        ) {
          recordSafely({
            version: 1,
            operation,
            scope: budget.scope,
            outcome: "unavailable",
          });
          throw new AccountRateLimitUnavailableError();
        }
        if (!result.allowed) {
          const exceeded = new AccountRateLimitExceededError(
            result.retryAfterSeconds,
          );
          recordSafely({
            version: 1,
            operation,
            scope: budget.scope,
            outcome: "exceeded",
            retryAfterSeconds: exceeded.retryAfterSeconds,
          });
          throw exceeded;
        }

        recordSafely({
          version: 1,
          operation,
          scope: budget.scope,
          outcome: "allowed",
        });
      }
    },
  };
}
