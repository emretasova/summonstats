import { describe, expect, it } from "vitest";

import { getCompanionCapability } from "./capabilities";
import { normalizeCompanionSnapshot } from "./normalize";
import {
  assertCompanionPolicy,
  isProhibitedCompanionText,
  parseManualConditions,
} from "./policy";
import { createCompanionOptions } from "./recommendations";
import { createRelayDelta } from "./relay";

function rawSnapshot(
  overrides: {
    currentGold?: number;
    currentHealth?: number;
    manualConditions?: string[];
  } = {},
) {
  return normalizeCompanionSnapshot({
    observedAt: new Date("2026-07-16T12:00:00.000Z"),
    manualConditions: overrides.manualConditions,
    gameStats: {
      gameMode: "CLASSIC",
      gameTime: 780,
      mapName: "Map11",
      mapNumber: 11,
      ignored: "not persisted",
    },
    activePlayer: {
      level: 11,
      currentGold: overrides.currentGold ?? 650,
      riotId: "MustNotPersist#EUW",
      summonerName: "MustNotPersist",
      abilities: { Q: { abilityLevel: 5 } },
      championStats: {
        currentHealth: overrides.currentHealth ?? 900,
        maxHealth: 1500,
        resourceValue: 420,
        resourceMax: 800,
        resourceType: "MANA",
        cooldownReduction: 10,
      },
    },
  });
}

describe("companion state and policy", () => {
  it("publishes a fixed disabled review capability", () => {
    expect(getCompanionCapability()).toMatchObject({
      state: "disabled_pending_riot_review",
      reviewFixtureAvailable: true,
      localGameClientEnabled: false,
      relayEnabled: false,
      pairingEnabled: false,
      tauriDistributionEnabled: false,
      pollIntervalMs: 1000,
      transientRetentionSeconds: 600,
    });
  });

  it("normalizes only the approved self/game subset and drops identity", () => {
    const snapshot = rawSnapshot({ manualConditions: ["even"] });
    expect(snapshot.self).toEqual({
      level: 11,
      currentGold: 650,
      currentHealth: 900,
      maxHealth: 1500,
      resourceValue: 420,
      resourceMax: 800,
      resourceType: "MANA",
    });
    expect(JSON.stringify(snapshot)).not.toContain("MustNotPersist");
    expect(JSON.stringify(snapshot)).not.toContain("abilities");
    expect(JSON.stringify(snapshot)).not.toContain("cooldown");
  });

  it("rejects malformed upstream numbers instead of coercing", () => {
    expect(() =>
      normalizeCompanionSnapshot({
        observedAt: new Date(),
        gameStats: {
          gameMode: "CLASSIC",
          gameTime: 1,
          mapName: "Map11",
          mapNumber: 11,
        },
        activePlayer: {
          level: "11",
          currentGold: 1,
          championStats: {
            currentHealth: 1,
            maxHealth: 2,
            resourceValue: 0,
            resourceMax: 0,
            resourceType: "NONE",
          },
        },
      }),
    ).toThrow("invalid_level");
  });

  it("allows only closed self/team manual conditions", () => {
    expect(parseManualConditions(["ahead", "lane_priority", "ahead"])).toEqual([
      "ahead",
      "lane_priority",
    ]);
    expect(() => parseManualConditions(["enemy_jungler_top"])).toThrow(
      "manual_condition_not_allowed",
    );
    expect(() => parseManualConditions(["opponent_recall_timer"])).toThrow(
      "manual_condition_not_allowed",
    );
  });

  it("rejects prohibited concepts anywhere in relay-shaped state", () => {
    const snapshot = rawSnapshot();
    expect(() => {
      assertCompanionPolicy({
        ...snapshot,
        enemyCooldown: 10,
      } as never);
    }).toThrow("prohibited_companion_concept");
    expect(isProhibitedCompanionText("track unseen position")).toBe(true);
  });

  it("returns at most three alternatives and never selects one", () => {
    const options = createCompanionOptions(
      rawSnapshot({ currentHealth: 1200, manualConditions: ["ahead"] }),
    );
    expect(options.map((item) => item.intent)).toEqual([
      "safe",
      "tempo",
      "aggressive",
    ]);
    expect(options).toHaveLength(3);
    expect(
      options.every((item) => item.limitations.includes("player_decides")),
    ).toBe(true);
  });

  it("uses own health and own gold/manual windows only", () => {
    const lowHealth = createCompanionOptions(
      rawSnapshot({ currentHealth: 300 }),
    );
    expect(lowHealth).toHaveLength(2);
    expect(lowHealth[0]?.requiredConditions).toEqual([
      "own_health_at_or_below_35_percent",
    ]);

    const recall = createCompanionOptions(
      rawSnapshot({ currentGold: 1400, manualConditions: ["recall_window"] }),
    );
    expect(recall).toHaveLength(2);
    expect(JSON.stringify(recall)).not.toMatch(
      /enemy|opponent|cooldown|unseen/i,
    );
  });

  it("returns no recommendation when evidence is insufficient", () => {
    expect(createCompanionOptions(rawSnapshot())).toEqual([]);
  });

  it("builds monotonically sequenced policy-safe relay deltas", () => {
    const delta = createRelayDelta(
      rawSnapshot({ manualConditions: ["even"] }),
      4,
    );
    expect(delta.sequence).toBe(4);
    expect(JSON.stringify(delta)).not.toContain("riotId");
    expect(() => createRelayDelta(rawSnapshot(), -1)).toThrow(
      "invalid_relay_sequence",
    );
  });
});
