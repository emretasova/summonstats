import type {
  AccountPrivacyDispatchClaim,
  AccountPrivacyDispatchRepository,
} from "@summonstats/database";
import { describe, expect, it, vi } from "vitest";

import {
  dispatchAccountPrivacyBatch,
  type AccountPrivacyDispatchPublisher,
} from "./account-privacy-dispatcher";

function claim(attempt = 1): AccountPrivacyDispatchClaim {
  return {
    jobRunId: "00000000-0000-4000-8000-000000000001",
    requestId: "prq_dispatch_fixture_01",
    requestType: "export",
    jobType: "account.export",
    idempotencyKey: "a".repeat(64),
    methodVersion: "account-privacy-v1",
    priority: 50,
    attempt,
    maxAttempts: 3,
    dispatchToken: "opaque-dispatch-token",
  };
}

function repository(claims: AccountPrivacyDispatchClaim[]) {
  return {
    claimNext: vi.fn(async () => claims.shift() ?? null),
    markDispatched: vi.fn(async () => undefined),
    markFailed: vi.fn(async () => ({
      state: "retry_scheduled" as const,
      availableAt: new Date("2026-07-15T00:00:01.000Z"),
    })),
  } satisfies AccountPrivacyDispatchRepository;
}

describe("account privacy outbox dispatcher", () => {
  it("publishes the durable identity and acknowledges exact evidence", async () => {
    const pending = claim();
    const store = repository([pending]);
    const publisher: AccountPrivacyDispatchPublisher = {
      enqueuePrepared: vi.fn(async (input) => ({
        queue: input.queue,
        jobId: `ss-${input.idempotencyKey}`,
        idempotencyKey: input.idempotencyKey,
      })),
    };

    await expect(
      dispatchAccountPrivacyBatch(store, publisher),
    ).resolves.toEqual({
      claimed: 1,
      dispatched: 1,
      retryScheduled: 0,
      deadLettered: 0,
    });
    expect(publisher.enqueuePrepared).toHaveBeenCalledWith({
      queue: "maintenance",
      jobType: "account.export",
      idempotencyKey: "a".repeat(64),
      methodVersion: "account-privacy-v1",
      data: { requestId: "prq_dispatch_fixture_01" },
      priority: 50,
      deliveryAttempts: 25,
    });
    expect(store.markDispatched).toHaveBeenCalledWith(
      pending,
      `ss-${"a".repeat(64)}`,
    );
  });

  it("persists only safe retry evidence when publication fails", async () => {
    const pending = claim();
    const store = repository([pending]);
    const unsafeMessage = "redis-credential-shaped-upstream-message";
    const publisher: AccountPrivacyDispatchPublisher = {
      enqueuePrepared: vi.fn(async () => {
        throw new Error(unsafeMessage);
      }),
    };

    await expect(
      dispatchAccountPrivacyBatch(store, publisher),
    ).resolves.toMatchObject({ retryScheduled: 1, dispatched: 0 });
    expect(store.markFailed).toHaveBeenCalledOnce();
    expect(
      JSON.stringify(vi.mocked(store.markFailed).mock.calls),
    ).not.toContain(unsafeMessage);
    expect(store.markDispatched).not.toHaveBeenCalled();
  });

  it("does not convert a post-publication acknowledgement failure into another state", async () => {
    const pending = claim();
    const store = repository([pending]);
    store.markDispatched = vi.fn(async () => {
      throw new Error("dispatch lease lost");
    });
    const publisher: AccountPrivacyDispatchPublisher = {
      enqueuePrepared: vi.fn(async (input) => ({
        queue: input.queue,
        jobId: `ss-${input.idempotencyKey}`,
        idempotencyKey: input.idempotencyKey,
      })),
    };

    await expect(dispatchAccountPrivacyBatch(store, publisher)).rejects.toThrow(
      /lease lost/,
    );
    expect(store.markFailed).not.toHaveBeenCalled();
  });
});
