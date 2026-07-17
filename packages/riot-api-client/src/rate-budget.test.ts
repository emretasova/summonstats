import { describe, expect, it } from "vitest";

import {
  createRiotRateBudget,
  RiotBudgetExceededError,
  RiotBudgetUnavailableError,
  type RiotAtomicBudgetStore,
} from "./rate-budget.js";

class FakeAtomicBudgetStore implements RiotAtomicBudgetStore {
  private readonly state = new Map<
    string,
    { count: number; resetAt: number; pausedUntil: number }
  >();

  consume(input: {
    key: string;
    limit: number;
    windowMs: number;
    nowMs: number;
  }) {
    const state = this.state.get(input.key) ?? {
      count: 0,
      resetAt: input.nowMs + input.windowMs,
      pausedUntil: 0,
    };
    if (state.pausedUntil > input.nowMs) {
      return Promise.resolve({
        allowed: false,
        retryAfterMs: state.pausedUntil - input.nowMs,
        remaining: 0,
      });
    }
    if (state.resetAt <= input.nowMs) {
      state.count = 0;
      state.resetAt = input.nowMs + input.windowMs;
    }
    const allowed = state.count < input.limit;
    if (allowed) state.count += 1;
    this.state.set(input.key, state);
    return Promise.resolve({
      allowed,
      retryAfterMs: allowed ? 0 : state.resetAt - input.nowMs,
      remaining: Math.max(0, input.limit - state.count),
    });
  }

  pause(input: { key: string; untilMs: number; nowMs: number }) {
    const state = this.state.get(input.key) ?? {
      count: 0,
      resetAt: input.untilMs,
      pausedUntil: 0,
    };
    state.pausedUntil = Math.max(state.pausedUntil, input.untilMs);
    this.state.set(input.key, state);
    return Promise.resolve();
  }
}

describe("distributed Riot rate budget", () => {
  it("enforces route and method windows with a fake clock", async () => {
    let now = 1_000;
    const budget = createRiotRateBudget({
      store: new FakeAtomicBudgetStore(),
      now: () => now,
      applicationWindows: [{ limit: 4, windowSeconds: 10 }],
      methodWindows: { matchById: [{ limit: 2, windowSeconds: 5 }] },
    });
    await budget.acquire({ route: "europe", method: "matchById" });
    await budget.acquire({ route: "europe", method: "matchById" });
    await expect(
      budget.acquire({ route: "europe", method: "matchById" }),
    ).rejects.toEqual(new RiotBudgetExceededError(5_000));
    await budget.acquire({ route: "asia", method: "matchById" });
    now += 5_000;
    await budget.acquire({ route: "europe", method: "matchById" });
  });

  it("honors Retry-After pause and fails closed when the store fails", async () => {
    let now = 1_000;
    const store = new FakeAtomicBudgetStore();
    const budget = createRiotRateBudget({
      store,
      now: () => now,
      applicationWindows: [{ limit: 10, windowSeconds: 60 }],
      methodWindows: {},
    });
    await budget.pause({
      route: "europe",
      method: "accountByRiotId",
      retryAfterSeconds: 8,
    });
    await expect(
      budget.acquire({ route: "europe", method: "accountByRiotId" }),
    ).rejects.toMatchObject({ retryAfterMs: 8_000 });
    now += 8_000;
    await budget.acquire({ route: "europe", method: "accountByRiotId" });

    const unavailable = createRiotRateBudget({
      store: {
        consume: () => Promise.reject(new Error("redis down")),
        pause: () => Promise.reject(new Error("redis down")),
      },
      applicationWindows: [{ limit: 1, windowSeconds: 1 }],
      methodWindows: {},
    });
    await expect(
      unavailable.acquire({ route: "europe", method: "matchById" }),
    ).rejects.toBeInstanceOf(RiotBudgetUnavailableError);
  });
});
