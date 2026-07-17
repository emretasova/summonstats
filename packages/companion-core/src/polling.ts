import { normalizeCompanionSnapshot } from "./normalize";
import type { CompanionSnapshot } from "./types";

const CLEANUP_AFTER_MS = 10 * 60 * 1000;

export interface CompanionSnapshotSource {
  read(): Promise<{ activePlayer: unknown; gameStats: unknown }>;
}

export type CompanionPollResult =
  | { state: "snapshot"; snapshot: CompanionSnapshot }
  | { state: "too_soon"; retryAfterMs: number }
  | { state: "unavailable"; safeError: "local_game_unavailable" };

export function createCompanionPollController(input: {
  source: CompanionSnapshotSource;
  now: () => Date;
  intervalMs?: number;
}) {
  const intervalMs = input.intervalMs ?? 1000;
  if (!Number.isInteger(intervalMs) || intervalMs < 1000 || intervalMs > 2000) {
    throw new Error("companion_poll_interval_out_of_bounds");
  }

  let lastPollAt: number | null = null;
  let snapshot: CompanionSnapshot | null = null;
  let endedAt: number | null = null;

  return {
    async poll(
      manualConditions: readonly string[] = [],
    ): Promise<CompanionPollResult> {
      const now = input.now();
      const nowMs = now.getTime();
      if (!Number.isFinite(nowMs)) throw new Error("invalid_clock");
      if (lastPollAt !== null && nowMs - lastPollAt < intervalMs) {
        return {
          state: "too_soon",
          retryAfterMs: intervalMs - (nowMs - lastPollAt),
        };
      }
      lastPollAt = nowMs;
      try {
        const raw = await input.source.read();
        snapshot = normalizeCompanionSnapshot({
          ...raw,
          manualConditions,
          observedAt: now,
        });
        endedAt = null;
        return { state: "snapshot", snapshot };
      } catch {
        return { state: "unavailable", safeError: "local_game_unavailable" };
      }
    },
    markGameEnded(): void {
      endedAt = input.now().getTime();
    },
    retainedSnapshot(): CompanionSnapshot | null {
      if (
        endedAt !== null &&
        input.now().getTime() - endedAt >= CLEANUP_AFTER_MS
      ) {
        snapshot = null;
      }
      return snapshot;
    },
  };
}
