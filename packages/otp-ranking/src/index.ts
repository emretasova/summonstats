import type { SpecialistScoreComponents } from "@summonstats/contracts";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function calculateSpecialistScore(
  components: SpecialistScoreComponents,
): number {
  const score =
    100 *
    (0.35 * clamp(components.playRate) +
      0.25 * clamp(components.adjustedWinRatePercentile) +
      0.2 * clamp(components.depth) +
      0.1 * clamp(components.roleConsistency) +
      0.1 * clamp(components.activity));

  return Math.round(score * 100) / 100;
}

export function depthComponent(championGames: number): number {
  return clamp(Math.sqrt(Math.max(0, championGames) / 100));
}

export function activityComponent(
  matchesLast30Days: number,
  daysSinceLastMatch: number,
): number {
  const volume = Math.min(1, Math.max(0, matchesLast30Days) / 20);
  const recency = 2 ** (-Math.max(0, daysSinceLastMatch) / 14);
  return clamp(volume * recency);
}
