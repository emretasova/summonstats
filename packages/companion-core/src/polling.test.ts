import { describe, expect, it } from "vitest";

import { createCompanionPollController } from "./polling";

const validRaw = {
  gameStats: {
    gameMode: "CLASSIC",
    gameTime: 10,
    mapName: "Map11",
    mapNumber: 11,
  },
  activePlayer: {
    level: 1,
    currentGold: 500,
    championStats: {
      currentHealth: 600,
      maxHealth: 600,
      resourceValue: 300,
      resourceMax: 300,
      resourceType: "MANA",
    },
  },
};

describe("companion polling lifecycle", () => {
  it("enforces at most one poll per second", async () => {
    let clock = new Date("2026-07-16T12:00:00.000Z");
    let reads = 0;
    const controller = createCompanionPollController({
      now: () => clock,
      source: {
        read: () => {
          reads += 1;
          return Promise.resolve(validRaw);
        },
      },
    });
    await expect(controller.poll()).resolves.toMatchObject({
      state: "snapshot",
    });
    await expect(controller.poll()).resolves.toEqual({
      state: "too_soon",
      retryAfterMs: 1000,
    });
    clock = new Date(clock.getTime() + 1000);
    await expect(controller.poll()).resolves.toMatchObject({
      state: "snapshot",
    });
    expect(reads).toBe(2);
  });

  it("rejects faster or unbounded polling configuration", () => {
    expect(() =>
      createCompanionPollController({
        now: () => new Date(),
        source: { read: () => Promise.resolve(validRaw) },
        intervalMs: 500,
      }),
    ).toThrow("companion_poll_interval_out_of_bounds");
  });

  it("reduces source/schema failures to a fixed unavailable state", async () => {
    const controller = createCompanionPollController({
      now: () => new Date("2026-07-16T12:00:00.000Z"),
      source: {
        read: () => Promise.reject(new Error("sensitive local error")),
      },
    });
    await expect(controller.poll()).resolves.toEqual({
      state: "unavailable",
      safeError: "local_game_unavailable",
    });
  });

  it("deletes transient state ten minutes after game end", async () => {
    let clock = new Date("2026-07-16T12:00:00.000Z");
    const controller = createCompanionPollController({
      now: () => clock,
      source: { read: () => Promise.resolve(validRaw) },
    });
    await controller.poll();
    controller.markGameEnded();
    clock = new Date(clock.getTime() + 599_999);
    expect(controller.retainedSnapshot()).not.toBeNull();
    clock = new Date(clock.getTime() + 1);
    expect(controller.retainedSnapshot()).toBeNull();
  });
});
