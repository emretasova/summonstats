import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  normalizeRankedSoloMatch,
  UnsupportedRiotQueueError,
} from "./match.js";

const subjectLookup = (value: string) =>
  createHash("sha256").update(`test-only\0${value}`).digest("hex");

function participant(participantId: number) {
  return {
    participantId,
    puuid: `TEST-PUUID-${String(participantId)}`,
    teamId: participantId <= 5 ? 100 : 200,
    championId: participantId,
    teamPosition: ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"][
      (participantId - 1) % 5
    ],
    win: participantId <= 5,
    kills: 1,
    deaths: 2,
    assists: 3,
    totalMinionsKilled: 100,
    neutralMinionsKilled: 10,
    goldEarned: 10_000,
    visionScore: 20,
    totalDamageDealtToChampions: 15_000,
    item0: 1001,
    item1: 0,
    item2: 0,
    item3: 0,
    item4: 0,
    item5: 0,
    item6: 3340,
    perks: {
      styles: [{ selections: [{ perk: 8005 }] }],
      statPerks: { defense: 5001, flex: 5008, offense: 5005 },
    },
  };
}

function matchPayload(queueId = 420) {
  return {
    metadata: {
      matchId: "EUW1_TEST_1",
      participants: Array.from(
        { length: 10 },
        (_, index) => `TEST-PUUID-${String(index + 1)}`,
      ),
    },
    info: {
      queueId,
      platformId: "EUW1",
      gameVersion: "16.9.1.1234",
      gameStartTimestamp: 1_700_000_000_000,
      gameEndTimestamp: 1_700_001_800_000,
      gameDuration: 1800,
      participants: Array.from({ length: 10 }, (_, index) =>
        participant(index + 1),
      ),
    },
  };
}

describe("Ranked Solo/Duo match normalization", () => {
  it("keeps a closed normalized projection and replaces PUUIDs with hashes", () => {
    const result = normalizeRankedSoloMatch({
      payload: matchPayload(),
      expectedMatchId: "EUW1_TEST_1",
      subjectLookup,
    });
    expect(result.queueId).toBe(420);
    expect(result.participants).toHaveLength(10);
    expect(result.participants[0]).toEqual(
      expect.objectContaining({
        participantId: 1,
        subjectLookupHash: subjectLookup("TEST-PUUID-1"),
        creepScore: 110,
        itemIds: [1001, 3340],
      }),
    );
    expect(JSON.stringify(result)).not.toContain("TEST-PUUID");
    expect(JSON.stringify(result)).not.toContain("metadata.participants");
  });

  it("rejects every non-420 queue and mismatched match identity", () => {
    expect(() =>
      normalizeRankedSoloMatch({
        payload: matchPayload(440),
        expectedMatchId: "EUW1_TEST_1",
        subjectLookup,
      }),
    ).toThrow(UnsupportedRiotQueueError);
    expect(() =>
      normalizeRankedSoloMatch({
        payload: matchPayload(),
        expectedMatchId: "EUW1_OTHER",
        subjectLookup,
      }),
    ).toThrow(/does not match/);
  });
});
