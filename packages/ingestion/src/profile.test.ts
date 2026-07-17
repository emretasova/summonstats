import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  normalizeAccountIdentity,
  normalizeChampionMasteries,
  normalizeRankedSoloEntries,
  normalizeSummonerProfile,
} from "./profile.js";

const subjectLookup = (value: string) =>
  createHash("sha256").update(`test-only\0${value}`).digest("hex");

describe("profile source normalization", () => {
  it("normalizes current identity and summoner state without retaining PUUID", () => {
    const identity = normalizeAccountIdentity({
      payload: { puuid: "TEST-PUUID", gameName: "Oyuncu", tagLine: "TR1" },
      subjectLookup,
    });
    const summoner = normalizeSummonerProfile({
      payload: {
        puuid: "TEST-PUUID",
        profileIconId: 12,
        summonerLevel: 100,
      },
      subjectLookup,
    });
    expect(identity.subjectLookupHash).toBe(subjectLookup("TEST-PUUID"));
    expect(summoner.subjectLookupHash).toBe(identity.subjectLookupHash);
    expect(JSON.stringify([identity, summoner])).not.toContain("TEST-PUUID");
  });

  it("retains Ranked Solo/Duo only and validates mastery timestamps", () => {
    expect(
      normalizeRankedSoloEntries([
        {
          queueType: "RANKED_SOLO_5x5",
          tier: "MASTER",
          rank: "I",
          leaguePoints: 101,
          wins: 30,
          losses: 20,
        },
        {
          queueType: "RANKED_FLEX_SR",
          tier: "GOLD",
          rank: "IV",
          leaguePoints: 0,
          wins: 1,
          losses: 1,
        },
      ]),
    ).toEqual([
      {
        queueId: 420,
        tier: "MASTER",
        division: "I",
        leaguePoints: 101,
        wins: 30,
        losses: 20,
      },
    ]);
    expect(
      normalizeChampionMasteries([
        {
          championId: 99,
          championLevel: 14,
          championPoints: 50_000,
          lastPlayTime: 1_700_000_000_000,
        },
      ]),
    ).toEqual([
      {
        championId: 99,
        championLevel: 14,
        championPoints: 50_000,
        lastPlayAt: "2023-11-14T22:13:20.000Z",
      },
    ]);
  });
});
