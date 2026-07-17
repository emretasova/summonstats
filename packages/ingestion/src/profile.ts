import {
  NORMALIZED_PROFILE_VERSION,
  RANKED_SOLO_QUEUE_ID,
  type NormalizedAccountIdentity,
  type NormalizedMasteryEntry,
  type NormalizedRankEntry,
  type NormalizedSummonerProfile,
} from "./types.js";
import { array, integer, lookupHash, record, string } from "./validation.js";

const rankTiers = [
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "EMERALD",
  "DIAMOND",
  "MASTER",
  "GRANDMASTER",
  "CHALLENGER",
] as const;
const divisions = ["I", "II", "III", "IV"] as const;

export function normalizeAccountIdentity(input: {
  payload: unknown;
  subjectLookup: (puuid: string) => string;
}): NormalizedAccountIdentity {
  const payload = record(input.payload, "account payload");
  return {
    schemaVersion: NORMALIZED_PROFILE_VERSION,
    subjectLookupHash: lookupHash(payload.puuid, input.subjectLookup),
    currentGameName: string(payload.gameName, "gameName", 127),
    currentTagLine: string(payload.tagLine, "tagLine", 32),
  };
}

export function normalizeSummonerProfile(input: {
  payload: unknown;
  subjectLookup: (puuid: string) => string;
}): NormalizedSummonerProfile {
  const payload = record(input.payload, "summoner payload");
  return {
    schemaVersion: NORMALIZED_PROFILE_VERSION,
    subjectLookupHash: lookupHash(payload.puuid, input.subjectLookup),
    profileIconId: integer(payload.profileIconId, "profileIconId"),
    summonerLevel: integer(payload.summonerLevel, "summonerLevel"),
  };
}

export function normalizeRankedSoloEntries(
  payload: unknown,
): NormalizedRankEntry[] {
  return array(payload, "league entries")
    .map((value): NormalizedRankEntry | undefined => {
      const entry = record(value, "league entry");
      if (entry.queueType !== "RANKED_SOLO_5x5") return undefined;
      const tier = string(entry.tier, "tier", 16).toUpperCase();
      if (!rankTiers.includes(tier as (typeof rankTiers)[number])) {
        throw new Error("Unknown official rank tier.");
      }
      const rank = entry.rank;
      const division =
        typeof rank === "string" &&
        divisions.includes(rank as (typeof divisions)[number])
          ? (rank as (typeof divisions)[number])
          : undefined;
      return {
        queueId: RANKED_SOLO_QUEUE_ID,
        tier: tier as NormalizedRankEntry["tier"],
        division,
        leaguePoints: integer(entry.leaguePoints, "leaguePoints"),
        wins: integer(entry.wins, "wins"),
        losses: integer(entry.losses, "losses"),
      };
    })
    .filter((entry): entry is NormalizedRankEntry => entry !== undefined);
}

export function normalizeChampionMasteries(
  payload: unknown,
): NormalizedMasteryEntry[] {
  return array(payload, "champion masteries").map((value) => {
    const entry = record(value, "champion mastery");
    return {
      championId: integer(entry.championId, "championId", 1),
      championLevel: integer(entry.championLevel, "championLevel"),
      championPoints: integer(entry.championPoints, "championPoints"),
      lastPlayAt: new Date(
        integer(entry.lastPlayTime, "lastPlayTime", 0),
      ).toISOString(),
    };
  });
}
