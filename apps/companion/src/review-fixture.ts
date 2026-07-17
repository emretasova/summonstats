import {
  createCompanionOptions,
  normalizeCompanionSnapshot,
  type CompanionManualCondition,
} from "@summonstats/companion-core";

export function buildReviewFixture(
  manualConditions: readonly CompanionManualCondition[],
) {
  const snapshot = normalizeCompanionSnapshot({
    observedAt: new Date("2026-07-16T12:00:00.000Z"),
    manualConditions,
    gameStats: {
      gameMode: "CLASSIC",
      gameTime: 842,
      mapName: "Map11",
      mapNumber: 11,
    },
    activePlayer: {
      level: 11,
      currentGold: 1320,
      championStats: {
        currentHealth: 1240,
        maxHealth: 1680,
        resourceValue: 510,
        resourceMax: 840,
        resourceType: "MANA",
      },
    },
  });
  return { snapshot, options: createCompanionOptions(snapshot) };
}
