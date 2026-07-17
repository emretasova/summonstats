import { assertCompanionPolicy } from "./policy";
import {
  COMPANION_RELAY_SCHEMA_VERSION,
  type CompanionRelayDelta,
  type CompanionSnapshot,
} from "./types";

export function createRelayDelta(
  snapshot: CompanionSnapshot,
  sequence: number,
): CompanionRelayDelta {
  if (!Number.isSafeInteger(sequence) || sequence < 0) {
    throw new Error("invalid_relay_sequence");
  }
  const delta: CompanionRelayDelta = {
    schemaVersion: COMPANION_RELAY_SCHEMA_VERSION,
    sequence,
    observedAt: snapshot.observedAt,
    game: snapshot.game,
    self: snapshot.self,
    manualConditions: snapshot.manualConditions,
  };
  assertCompanionPolicy(delta);
  return delta;
}
