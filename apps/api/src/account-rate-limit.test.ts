import { describe, expect, it, vi } from "vitest";

import {
  AccountRateLimitExceededError,
  AccountRateLimitUnavailableError,
} from "./account-boundaries.js";
import {
  createStoredAccountMutationRateLimiter,
  type AccountRateLimitStore,
} from "./account-rate-limit.js";

describe("account mutation rate limiting", () => {
  it("uses hashed global and operation-specific distributed budgets", async () => {
    const consume = vi.fn<AccountRateLimitStore["consume"]>(async () => ({
      allowed: true,
      retryAfterSeconds: 0,
    }));
    const limiter = createStoredAccountMutationRateLimiter({ consume });

    await limiter.consume({
      userId: "internal-user-id",
      operation: "privacy.request",
    });

    expect(consume).toHaveBeenCalledTimes(2);
    expect(consume.mock.calls[0]![0]).toMatchObject({
      limit: 60,
      windowSeconds: 60,
    });
    expect(consume.mock.calls[1]![0]).toMatchObject({
      limit: 3,
      windowSeconds: 3_600,
    });
    expect(JSON.stringify(consume.mock.calls)).not.toContain(
      "internal-user-id",
    );
  });

  it("returns a bounded retry delay when a budget is exhausted", async () => {
    const store: AccountRateLimitStore = {
      async consume(input) {
        return input.key.endsWith(":device.revoke")
          ? { allowed: false, retryAfterSeconds: 12.2 }
          : { allowed: true, retryAfterSeconds: 0 };
      },
    };
    const limiter = createStoredAccountMutationRateLimiter(store);

    await expect(
      limiter.consume({
        userId: "internal-user-id",
        operation: "device.revoke",
      }),
    ).rejects.toEqual(new AccountRateLimitExceededError(13));
  });

  it("records only sanitized versioned budget outcomes", async () => {
    const recordEvent = vi.fn();
    const limiter = createStoredAccountMutationRateLimiter(
      {
        async consume(input) {
          return input.key.endsWith(":privacy.request")
            ? { allowed: false, retryAfterSeconds: 7.2 }
            : { allowed: true, retryAfterSeconds: 0 };
        },
      },
      recordEvent,
    );

    await expect(
      limiter.consume({
        userId: "internal-user-id",
        operation: "privacy.request",
      }),
    ).rejects.toEqual(new AccountRateLimitExceededError(8));
    expect(recordEvent.mock.calls).toEqual([
      [
        {
          version: 1,
          operation: "privacy.request",
          scope: "global",
          outcome: "allowed",
        },
      ],
      [
        {
          version: 1,
          operation: "privacy.request",
          scope: "operation",
          outcome: "exceeded",
          retryAfterSeconds: 8,
        },
      ],
    ]);
    expect(JSON.stringify(recordEvent.mock.calls)).not.toContain(
      "internal-user-id",
    );
  });

  it("fails closed when the distributed store is unavailable", async () => {
    const recordEvent = vi.fn();
    const limiter = createStoredAccountMutationRateLimiter(
      {
        async consume() {
          throw new Error("redis unavailable");
        },
      },
      recordEvent,
    );

    await expect(
      limiter.consume({
        userId: "internal-user-id",
        operation: "preferences.update",
      }),
    ).rejects.toBeInstanceOf(AccountRateLimitUnavailableError);
    expect(recordEvent).toHaveBeenCalledWith({
      version: 1,
      operation: "preferences.update",
      scope: "global",
      outcome: "unavailable",
    });
  });

  it("rejects malformed store evidence instead of emitting an invalid retry", async () => {
    const limiter = createStoredAccountMutationRateLimiter({
      async consume() {
        return { allowed: false, retryAfterSeconds: Number.NaN };
      },
    });

    await expect(
      limiter.consume({
        userId: "internal-user-id",
        operation: "player.save",
      }),
    ).rejects.toBeInstanceOf(AccountRateLimitUnavailableError);
  });

  it("does not let a telemetry failure alter an allowed mutation", async () => {
    const limiter = createStoredAccountMutationRateLimiter(
      {
        async consume() {
          return { allowed: true, retryAfterSeconds: 0 };
        },
      },
      () => {
        throw new Error("telemetry unavailable");
      },
    );

    await expect(
      limiter.consume({
        userId: "internal-user-id",
        operation: "player.save",
      }),
    ).resolves.toBeUndefined();
  });
});
