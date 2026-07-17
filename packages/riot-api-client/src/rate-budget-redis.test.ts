import { describe, expect, it, vi } from "vitest";

import {
  createRedisRiotBudgetStore,
  RIOT_BUDGET_CONSUME_LUA,
  RIOT_BUDGET_PAUSE_LUA,
} from "./rate-budget-redis.js";

describe("Redis Riot budget adapter", () => {
  it("uses one atomic script per window and validates tuples", async () => {
    const redis = {
      eval: vi.fn<() => Promise<unknown>>(() => Promise.resolve([1, 0, 4])),
    };
    const store = createRedisRiotBudgetStore(redis);
    await expect(
      store.consume({ key: "safe", limit: 5, windowMs: 1000, nowMs: 10 }),
    ).resolves.toEqual({ allowed: true, retryAfterMs: 0, remaining: 4 });
    expect(redis.eval).toHaveBeenCalledWith(
      RIOT_BUDGET_CONSUME_LUA,
      1,
      "safe",
      10,
      5,
      1000,
    );

    redis.eval.mockResolvedValueOnce(["yes"]);
    await expect(
      store.consume({ key: "safe", limit: 5, windowMs: 1000, nowMs: 10 }),
    ).rejects.toThrow(/invalid/);
  });

  it("extends pauses atomically", async () => {
    const redis = {
      eval: vi.fn<() => Promise<unknown>>(() => Promise.resolve(1000)),
    };
    const store = createRedisRiotBudgetStore(redis);
    await store.pause({ key: "pause", untilMs: 2000, nowMs: 1000 });
    expect(redis.eval).toHaveBeenCalledWith(
      RIOT_BUDGET_PAUSE_LUA,
      1,
      "pause",
      2000,
      1000,
    );
  });
});
