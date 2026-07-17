import { describe, expect, it, vi } from "vitest";

import { executeIdempotentJob, type JobExecutionStore } from "./executor";

function createStore(claimState: "claimed" | "duplicate" = "claimed") {
  return {
    claim: vi.fn(async () => claimState),
    markSucceeded: vi.fn(async () => undefined),
    markFailed: vi.fn(async () => undefined),
    moveToDeadLetter: vi.fn(async () => undefined),
  } satisfies JobExecutionStore;
}

const baseClaim = {
  queue: "interactive" as const,
  jobType: "player.refresh",
  idempotencyKey: "a".repeat(64),
  methodVersion: "player-refresh-v1",
  attempt: 1,
  maxAttempts: 5,
};

describe("idempotent worker execution", () => {
  it("does not execute a duplicate delivery", async () => {
    const store = createStore("duplicate");
    const task = vi.fn(async () => "unreachable");

    await expect(executeIdempotentJob(baseClaim, store, task)).resolves.toEqual(
      {
        state: "duplicate",
      },
    );
    expect(task).not.toHaveBeenCalled();
    expect(store.markSucceeded).not.toHaveBeenCalled();
  });

  it("marks successful work exactly once", async () => {
    const store = createStore();

    await expect(
      executeIdempotentJob(baseClaim, store, async () => "done"),
    ).resolves.toEqual({
      state: "succeeded",
      result: "done",
    });
    expect(store.markSucceeded).toHaveBeenCalledOnce();
    expect(store.markFailed).not.toHaveBeenCalled();
  });

  it("moves only the final failed attempt to a safe dead letter", async () => {
    const store = createStore();
    const unsafeMessage = "sensitive-upstream-error-value";

    await expect(
      executeIdempotentJob({ ...baseClaim, attempt: 5 }, store, async () =>
        Promise.reject(new Error(unsafeMessage)),
      ),
    ).rejects.toThrow(unsafeMessage);

    expect(store.markFailed).toHaveBeenCalledOnce();
    expect(store.moveToDeadLetter).toHaveBeenCalledOnce();
    expect(JSON.stringify(store.moveToDeadLetter.mock.calls)).not.toContain(
      unsafeMessage,
    );
  });
});
