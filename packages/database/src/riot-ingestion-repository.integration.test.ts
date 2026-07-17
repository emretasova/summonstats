import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SummonStatsDatabase } from "./client";
import { createRawRiotCaptureRepository } from "./raw-source-repository";
import { createPublicAggregationRepository } from "./public-aggregation-repository";
import { createPublicRiotReadRepository } from "./public-riot-repository";
import { createRiotIngestionRepository } from "./riot-ingestion-repository";
import {
  championMasterySnapshots,
  championRoleAggregates,
  normalizedMatches,
  normalizedMatchParticipants,
  normalizedTimelineEvents,
  rankSnapshots,
  riotAccounts,
  sourceObjects,
} from "./schema";

const openClients: PGlite[] = [];
const observedAt = new Date("2026-07-16T10:00:00.000Z");

async function setup() {
  const client = new PGlite();
  openClients.push(client);
  const raw = drizzle({ client });
  await migrate(raw, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  return {
    raw,
    db: raw as unknown as SummonStatsDatabase,
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

async function sourceRefs(db: SummonStatsDatabase, count: number) {
  const rows = await db
    .insert(sourceObjects)
    .values(
      Array.from({ length: count }, (_, index) => ({
        endpointFamily: "match-v5",
        route: "EUROPE",
        regionalCluster: "EUROPE" as const,
        objectKey: `riot-raw/fixture-${String(index)}.json.gz`,
        checksumSha256: String(index).padStart(64, "a").slice(-64),
        capturedAt: observedAt,
        expiresAt: new Date("2026-08-15T10:00:00.000Z"),
      })),
    )
    .returning({ id: sourceObjects.id });
  return rows.map((row) => row.id);
}

describe("Riot ingestion persistence", () => {
  it("stores gzip source metadata only after object storage succeeds", async () => {
    const { raw, db } = await setup();
    const store = { put: vi.fn(() => Promise.resolve()) };
    const repository = createRawRiotCaptureRepository(db, store);
    await expect(
      repository.capture({
        endpoint: "matchById",
        route: "EUROPE",
        sourceRef: "EUW1_TEST_1",
        payload: { metadata: { matchId: "EUW1_TEST_1" } },
        capturedAt: observedAt,
      }),
    ).resolves.toMatchObject({ sourceObjectRef: expect.any(String) });
    expect(store.put).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: "application/json",
        contentEncoding: "gzip",
        expiresAt: new Date("2026-08-15T10:00:00.000Z"),
      }),
    );
    expect(await raw.select().from(sourceObjects)).toHaveLength(1);

    const failing = createRawRiotCaptureRepository(db, {
      put: () => Promise.reject(new Error("object store unavailable")),
    });
    await expect(
      failing.capture({
        endpoint: "matchById",
        route: "EUROPE",
        sourceRef: "EUW1_TEST_2",
        payload: {},
        capturedAt: observedAt,
      }),
    ).rejects.toThrow(/unavailable/);
    expect(await raw.select().from(sourceObjects)).toHaveLength(1);
  });

  it("persists protected profile and idempotent normalized match projections", async () => {
    const { raw, db } = await setup();
    const refs = await sourceRefs(db, 7);
    const repository = createRiotIngestionRepository(db);
    const subjectHash = "b".repeat(64);
    const player = await repository.persistPlayerRefresh({
      platform: "EUW1",
      identity: {
        schemaVersion: "normalized-profile-v1.0.0",
        subjectLookupHash: subjectHash,
        currentGameName: "Fixture Player",
        currentTagLine: "EUW",
      },
      summoner: {
        schemaVersion: "normalized-profile-v1.0.0",
        subjectLookupHash: subjectHash,
        profileIconId: 1,
        summonerLevel: 100,
      },
      ranks: [
        {
          queueId: 420,
          tier: "MASTER",
          division: "I",
          leaguePoints: 10,
          wins: 20,
          losses: 10,
        },
      ],
      masteries: [
        {
          championId: 103,
          championLevel: 14,
          championPoints: 100_000,
          lastPlayAt: observedAt.toISOString(),
        },
      ],
      protectedPuuid: {
        ciphertext: "ssri1.1.nonce.tag.puuid",
        lookupHash: subjectHash,
        keyVersion: 1,
      },
      sourceObjectRefs: refs.slice(0, 5),
      observedAt,
    });
    expect(await raw.select().from(rankSnapshots)).toHaveLength(1);
    expect(await raw.select().from(championMasterySnapshots)).toHaveLength(1);

    const persistMatch = () =>
      repository.persistRankedMatch({
        playerRef: player.playerRef,
        match: {
          schemaVersion: "normalized-match-v1.0.0",
          riotMatchId: "EUW1_TEST_1",
          platformId: "EUW1",
          queueId: 420,
          gameVersion: "16.9.1",
          gameStartAt: observedAt.toISOString(),
          gameEndAt: new Date("2026-07-16T10:30:00.000Z").toISOString(),
          durationSeconds: 1800,
          participants: [
            {
              participantId: 1,
              subjectLookupHash: subjectHash,
              teamId: 100,
              championId: 103,
              role: "MIDDLE",
              win: true,
              kills: 3,
              deaths: 1,
              assists: 8,
              creepScore: 200,
              goldEarned: 12_000,
              visionScore: 20,
              damageToChampions: 18_000,
              itemIds: [6655],
              perkIds: [8112],
            },
          ],
        },
        timeline: {
          schemaVersion: "normalized-timeline-v1.0.0",
          riotMatchId: "EUW1_TEST_1",
          frameIntervalMs: 60_000,
          events: [
            {
              eventIndex: 0,
              type: "ITEM_PURCHASED",
              timestampMs: 70_000,
              actorParticipantId: 1,
              assistingParticipantIds: [],
              itemId: 1001,
            },
          ],
          itemPaths: [
            {
              participantId: 1,
              purchases: [{ timestampMs: 70_000, itemId: 1001 }],
            },
          ],
        },
        protectedMatchId: {
          ciphertext: "ssri1.1.nonce.tag.match",
          lookupHash: "d".repeat(64),
          keyVersion: 1,
        },
        dataDragonVersion: "16.9.1",
        sourceObjectRefs: refs.slice(5, 7),
      });

    await expect(persistMatch()).resolves.toBe("inserted");
    await expect(persistMatch()).resolves.toBe("duplicate");
    expect(await raw.select().from(normalizedMatches)).toHaveLength(1);
    expect(await raw.select().from(normalizedMatchParticipants)).toHaveLength(
      1,
    );
    expect(await raw.select().from(normalizedTimelineEvents)).toHaveLength(1);
    await expect(
      createPublicAggregationRepository(db).rebuild(observedAt),
    ).resolves.toEqual({
      championRoleCohorts: 1,
      matchupCohorts: 0,
      specialistCandidates: 0,
      methodologyVersion: "public-aggregation-v1.0.0",
    });
    expect(await raw.select().from(championRoleAggregates)).toHaveLength(1);
    const reads = createPublicRiotReadRepository(db);
    await expect(reads.getPlayer(player.playerRef)).resolves.toMatchObject({
      playerId: player.playerRef,
      platform: "EUW1",
      currentRiotId: { gameName: "Fixture Player", tagLine: "EUW" },
      officialRank: { tier: "MASTER", queue: "RANKED_SOLO_5x5" },
    });
    await expect(
      reads.listPlayerMatches({ playerId: player.playerRef, count: 20 }),
    ).resolves.toMatchObject({
      playerId: player.playerRef,
      items: [
        {
          queueId: 420,
          championId: 103,
          role: "MIDDLE",
          creepScore: 200,
        },
      ],
    });
    const [account] = await raw.select().from(riotAccounts);
    expect(account!.puuidCiphertext).not.toContain("transient");
  });
});
