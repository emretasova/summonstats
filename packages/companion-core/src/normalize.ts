import { assertCompanionPolicy, parseManualConditions } from "./policy";
import {
  COMPANION_NORMALIZER_VERSION,
  type CompanionGameState,
  type CompanionSelfState,
  type CompanionSnapshot,
} from "./types";

function object(value: unknown, code: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(code);
  }
  return value as Record<string, unknown>;
}

function finiteNumber(
  value: unknown,
  code: string,
  minimum: number,
  maximum: number,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new Error(code);
  }
  return value;
}

function boundedString(value: unknown, code: string, maximum = 48): string {
  if (
    typeof value !== "string" ||
    value.length < 1 ||
    value.length > maximum ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new Error(code);
  }
  return value;
}

export function normalizeGameStats(value: unknown): CompanionGameState {
  const input = object(value, "invalid_game_stats");
  return {
    gameMode: boundedString(input.gameMode, "invalid_game_mode", 32),
    gameTimeSeconds: finiteNumber(
      input.gameTime,
      "invalid_game_time",
      0,
      6 * 60 * 60,
    ),
    mapNumber: finiteNumber(input.mapNumber, "invalid_map_number", 0, 10_000),
    mapName: boundedString(input.mapName, "invalid_map_name", 48),
  };
}

export function normalizeActivePlayer(value: unknown): CompanionSelfState {
  const input = object(value, "invalid_active_player");
  const stats = object(input.championStats, "invalid_champion_stats");
  const maxHealth = finiteNumber(
    stats.maxHealth,
    "invalid_max_health",
    1,
    100_000,
  );
  const currentHealth = finiteNumber(
    stats.currentHealth,
    "invalid_current_health",
    0,
    maxHealth,
  );
  const resourceMax = finiteNumber(
    stats.resourceMax,
    "invalid_resource_max",
    0,
    100_000,
  );
  return {
    level: finiteNumber(input.level, "invalid_level", 1, 18),
    currentGold: finiteNumber(
      input.currentGold,
      "invalid_current_gold",
      0,
      100_000,
    ),
    currentHealth,
    maxHealth,
    resourceValue: finiteNumber(
      stats.resourceValue,
      "invalid_resource_value",
      0,
      resourceMax,
    ),
    resourceMax,
    resourceType: boundedString(
      stats.resourceType,
      "invalid_resource_type",
      24,
    ),
  };
}

export function normalizeCompanionSnapshot(input: {
  activePlayer: unknown;
  gameStats: unknown;
  manualConditions?: readonly string[];
  observedAt: Date;
}): CompanionSnapshot {
  if (!Number.isFinite(input.observedAt.getTime())) {
    throw new Error("invalid_observed_at");
  }
  const snapshot: CompanionSnapshot = {
    schemaVersion: COMPANION_NORMALIZER_VERSION,
    observedAt: input.observedAt.toISOString(),
    game: normalizeGameStats(input.gameStats),
    self: normalizeActivePlayer(input.activePlayer),
    manualConditions: parseManualConditions(input.manualConditions ?? []),
  };
  assertCompanionPolicy(snapshot);
  return snapshot;
}
