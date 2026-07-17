import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import { createAccountRepository } from "./account-repository";
import type { SummonStatsDatabase } from "./client";
import {
  accountPrivacyRequests,
  applicationDevices,
  applicationUsers,
  authIdentities,
  authSessions,
  jobRuns,
  normalizedItemPaths,
  normalizedMatches,
  normalizedMatchParticipants,
  normalizedTimelineEvents,
  rankSnapshots,
  riotAccounts,
  riotPlatformAccounts,
  savedMatchups,
  sourceObjects,
  suppressionTombstones,
  userPreferences,
  userRiotAccountLinks,
} from "./schema";

const openClients: PGlite[] = [];

async function createTestDatabase() {
  const client = new PGlite();
  openClients.push(client);
  const db = drizzle({ client });
  await migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  return db;
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

describe("initial PostgreSQL schema", () => {
  it("persists protected PUUID identity with opaque platform membership", async () => {
    const db = await createTestDatabase();
    const now = new Date("2026-07-15T00:00:00.000Z");

    const [account] = await db
      .insert(riotAccounts)
      .values({
        publicId: "ply_fixture01",
        puuidCiphertext: "ciphertext:fixture-only",
        puuidLookupHash: "a".repeat(64),
        puuidKeyVersion: 1,
        currentGameName: "Fixture Player",
        currentTagLine: "EUW",
        identityRefreshedAt: now,
      })
      .returning();

    const [platformAccount] = await db
      .insert(riotPlatformAccounts)
      .values({
        riotAccountId: account!.id,
        platform: "EUW1",
        summonerLevel: 100,
        lastResolvedAt: now,
      })
      .returning();

    await expect(
      db.insert(rankSnapshots).values({
        platformAccountId: platformAccount!.id,
        queueId: 440,
        tier: "MASTER",
        leaguePoints: 100,
        wins: 50,
        losses: 40,
        observedAt: now,
        sourceVersion: "league-v4-fixture",
      }),
    ).rejects.toThrow();

    const rows = await db.select().from(riotAccounts);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      publicId: "ply_fixture01",
      currentTagLine: "EUW",
    });
    expect(JSON.stringify(rows[0])).not.toContain("puuid-fixture");
    expect(platformAccount).toMatchObject({
      summonerIdCiphertext: null,
      summonerIdKeyVersion: null,
    });
  });

  it("enforces durable job idempotency and suppression uniqueness", async () => {
    const db = await createTestDatabase();
    const idempotencyKey = "b".repeat(64);

    const job = {
      queue: "interactive" as const,
      jobType: "player.refresh",
      idempotencyKey,
      trigger: "public_search",
      priority: 10,
      methodVersion: "player-refresh-v1",
    };

    await db.insert(jobRuns).values(job);
    await expect(db.insert(jobRuns).values(job)).rejects.toThrow();

    const tombstone = {
      subjectTokenHash: "c".repeat(64),
      reasonClass: "deletion",
    };
    await db.insert(suppressionTombstones).values(tombstone);
    await expect(
      db.insert(suppressionTombstones).values(tombstone),
    ).rejects.toThrow();
  });

  it("separates saved public players from verified Riot ownership", async () => {
    const db = await createTestDatabase();
    const now = new Date("2026-07-15T00:00:00.000Z");
    const [user] = await db
      .insert(applicationUsers)
      .values({ email: "m4@example.com", emailVerified: now, locale: "tr" })
      .returning();
    const [savedAccount, ownedAccount] = await db
      .insert(riotAccounts)
      .values([
        {
          publicId: "ply_m4saved01",
          puuidCiphertext: "ciphertext:saved",
          puuidLookupHash: "d".repeat(64),
          puuidKeyVersion: 1,
          currentGameName: "Saved Player",
          currentTagLine: "EUW",
          identityRefreshedAt: now,
        },
        {
          publicId: "ply_m4owned01",
          puuidCiphertext: "ciphertext:owned",
          puuidLookupHash: "e".repeat(64),
          puuidKeyVersion: 1,
          currentGameName: "Owned Player",
          currentTagLine: "TR1",
          identityRefreshedAt: now,
        },
      ])
      .returning();

    await db.insert(userPreferences).values({
      userId: user!.id,
      locale: "tr",
      timezone: "Europe/Istanbul",
    });
    await db.insert(userRiotAccountLinks).values({
      userId: user!.id,
      riotAccountId: savedAccount!.id,
      relationship: "saved",
      evidenceType: "none",
    });

    await expect(
      db.insert(userRiotAccountLinks).values({
        userId: user!.id,
        riotAccountId: ownedAccount!.id,
        relationship: "owned",
        evidenceType: "none",
      }),
    ).rejects.toThrow();

    await db.insert(userRiotAccountLinks).values({
      userId: user!.id,
      riotAccountId: ownedAccount!.id,
      relationship: "owned",
      evidenceType: "rso",
      evidenceReference: "reviewed-rso-subject-ref",
      verifiedAt: now,
    });

    const links = await db.select().from(userRiotAccountLinks);
    expect(links.map((link) => link.relationship).sort()).toEqual([
      "owned",
      "saved",
    ]);
  });

  it("keeps OAuth identities disabled and privacy operations idempotent", async () => {
    const db = await createTestDatabase();
    const [user] = await db
      .insert(applicationUsers)
      .values({ email: "privacy@example.com" })
      .returning();

    await expect(
      db.insert(authIdentities).values({
        userId: user!.id,
        type: "oauth",
        provider: "riot",
        providerAccountId: "unapproved-rso-subject",
      }),
    ).rejects.toThrow();

    const request = {
      userId: user!.id,
      requestType: "export" as const,
      idempotencyKey: "f".repeat(64),
    };
    const [created] = await db
      .insert(accountPrivacyRequests)
      .values(request)
      .returning();
    await expect(
      db.insert(accountPrivacyRequests).values(request),
    ).rejects.toThrow();
    expect(created!.publicId).toMatch(/^prq_[A-Za-z0-9_-]{8,64}$/);
  });

  it("runs durable account, saved-content, session, and privacy repository flows", async () => {
    const db = await createTestDatabase();
    const repository = createAccountRepository(
      db as unknown as SummonStatsDatabase,
    );
    const now = new Date("2026-07-15T08:00:00.000Z");
    const [user, deletingUser] = await db
      .insert(applicationUsers)
      .values([
        { email: "repository@example.com", emailVerified: now },
        { email: "deleting@example.com", emailVerified: now },
      ])
      .returning();
    await db.insert(authSessions).values([
      {
        sessionToken: "active-session-token-1234",
        userId: user!.id,
        expires: new Date("2026-07-16T08:00:00.000Z"),
      },
      {
        sessionToken: "delete-session-token-1234",
        userId: deletingUser!.id,
        expires: new Date("2026-07-16T08:00:00.000Z"),
      },
    ]);
    const [activeDevice] = await db
      .insert(applicationDevices)
      .values([
        {
          userId: user!.id,
          displayName: "Windows companion",
          publicKeyHash: "8".repeat(64),
          lastSeenAt: now,
        },
        {
          userId: deletingUser!.id,
          displayName: "Test device",
          publicKeyHash: "9".repeat(64),
        },
      ])
      .returning();

    const [riotAccount] = await db
      .insert(riotAccounts)
      .values({
        publicId: "ply_repository01",
        puuidCiphertext: "ciphertext:repository",
        puuidLookupHash: "8".repeat(64),
        puuidKeyVersion: 1,
        currentGameName: "Repository Player",
        currentTagLine: "EUW",
        identityRefreshedAt: now,
      })
      .returning();
    await db.insert(riotPlatformAccounts).values({
      riotAccountId: riotAccount!.id,
      platform: "EUW1",
      lastResolvedAt: now,
    });

    await expect(
      repository.resolveActiveSession(
        "active-session-token-1234",
        new Date("2026-07-15T09:00:00.000Z"),
      ),
    ).resolves.toBe(user!.id);
    await expect(
      repository.resolveActiveSession(
        "active-session-token-1234",
        new Date("2026-07-17T09:00:00.000Z"),
      ),
    ).resolves.toBeNull();

    await expect(
      repository.updatePreferences(user!.id, {
        locale: "tr",
        timezone: "Europe/Istanbul",
        analyticsConsent: true,
      }),
    ).resolves.toEqual({
      locale: "tr",
      timezone: "Europe/Istanbul",
      analyticsConsent: true,
      productEmailConsent: false,
    });
    await repository.savePlayer(user!.id, "ply_repository01", {
      relationship: "followed",
    });
    await repository.savePlayer(user!.id, "ply_repository01", {
      relationship: "saved",
    });
    await repository.saveMatchup(user!.id, {
      championId: 103,
      opponentChampionId: 238,
      role: "MIDDLE",
    });
    await repository.saveMatchup(user!.id, {
      championId: 103,
      opponentChampionId: 238,
      role: "MIDDLE",
    });
    await expect(repository.listSavedPlayers(user!.id)).resolves.toMatchObject([
      {
        playerId: "ply_repository01",
        platforms: ["EUW1"],
        relationship: "saved",
      },
    ]);
    await expect(repository.listSavedMatchups(user!.id)).resolves.toMatchObject(
      [{ championId: 103, opponentChampionId: 238, role: "MIDDLE" }],
    );
    await expect(repository.listDevices(user!.id)).resolves.toMatchObject([
      {
        deviceId: activeDevice!.publicId,
        displayName: "Windows companion",
        lastSeenAt: now.toISOString(),
      },
    ]);
    await repository.revokeDevice(user!.id, activeDevice!.publicId, now);
    await expect(repository.listDevices(user!.id)).resolves.toEqual([]);

    await repository.revokeCurrentSession(
      user!.id,
      "active-session-token-1234",
    );
    await expect(
      repository.resolveActiveSession(
        "active-session-token-1234",
        new Date("2026-07-15T09:00:00.000Z"),
      ),
    ).resolves.toBeNull();

    const exportInput = {
      userId: user!.id,
      requestType: "export" as const,
      idempotencyKeyHash: "7".repeat(64),
      now,
    };
    const firstExport = await repository.requestPrivacyOperation(exportInput);
    const repeatedExport =
      await repository.requestPrivacyOperation(exportInput);
    expect(repeatedExport).toEqual(firstExport);

    await repository.requestPrivacyOperation({
      userId: deletingUser!.id,
      requestType: "delete",
      idempotencyKeyHash: "6".repeat(64),
      now,
    });
    await expect(
      repository.resolveActiveSession(
        "delete-session-token-1234",
        new Date("2026-07-15T09:00:00.000Z"),
      ),
    ).resolves.toBeNull();

    const [deletedUserState] = await db
      .select({ lifecycleState: applicationUsers.lifecycleState })
      .from(applicationUsers)
      .where(eq(applicationUsers.id, deletingUser!.id));
    const [revokedDevice] = await db
      .select({ revokedAt: applicationDevices.revokedAt })
      .from(applicationDevices)
      .where(eq(applicationDevices.userId, deletingUser!.id));
    expect(deletedUserState!.lifecycleState).toBe("deletion_requested");
    expect(revokedDevice!.revokedAt).toEqual(now);
    expect(await db.select().from(jobRuns)).toHaveLength(2);
    expect(await db.select().from(savedMatchups)).toHaveLength(1);
  });

  it("persists only queue 420 normalized match, participant, timeline, and item-path projections", async () => {
    const db = await createTestDatabase();
    const capturedAt = new Date("2026-07-16T00:00:00.000Z");
    const [source] = await db
      .insert(sourceObjects)
      .values({
        endpointFamily: "match-v5",
        route: "europe",
        regionalCluster: "EUROPE",
        objectKey: "riot-raw/2026-07-16/test.json.gz",
        checksumSha256: "a".repeat(64),
        capturedAt,
        expiresAt: new Date("2026-08-15T00:00:00.000Z"),
        parserStatus: "normalized",
        parserVersion: "normalized-match-v1.0.0",
      })
      .returning();

    await expect(
      db.insert(normalizedMatches).values({
        sourceObjectId: source!.id,
        riotMatchIdCiphertext: "ciphertext:test-invalid",
        riotMatchIdLookupHash: "b".repeat(64),
        riotMatchIdKeyVersion: 1,
        platform: "EUW1",
        regionalCluster: "EUROPE",
        queueId: 440,
        gameVersion: "16.9.1",
        gameStartedAt: capturedAt,
        gameEndedAt: new Date("2026-07-16T00:30:00.000Z"),
        durationSeconds: 1800,
        normalizationVersion: "normalized-match-v1.0.0",
      }),
    ).rejects.toThrow();

    const [match] = await db
      .insert(normalizedMatches)
      .values({
        sourceObjectId: source!.id,
        riotMatchIdCiphertext: "ciphertext:test-match",
        riotMatchIdLookupHash: "c".repeat(64),
        riotMatchIdKeyVersion: 1,
        platform: "EUW1",
        regionalCluster: "EUROPE",
        queueId: 420,
        gameVersion: "16.9.1",
        dataDragonVersion: "16.9.1",
        gameStartedAt: capturedAt,
        gameEndedAt: new Date("2026-07-16T00:30:00.000Z"),
        durationSeconds: 1800,
        normalizationVersion: "normalized-match-v1.0.0",
      })
      .returning();
    await db.insert(normalizedMatchParticipants).values({
      matchId: match!.id,
      participantId: 1,
      subjectLookupHash: "d".repeat(64),
      teamId: 100,
      championId: 103,
      role: "MIDDLE",
      win: true,
      kills: 4,
      deaths: 2,
      assists: 8,
      creepScore: 210,
      goldEarned: 12_000,
      visionScore: 24,
      damageToChampions: 20_000,
      itemIds: [6655, 3020],
      perkIds: [8112, 5008],
      normalizationVersion: "normalized-match-v1.0.0",
    });
    await db.insert(normalizedTimelineEvents).values({
      matchId: match!.id,
      eventIndex: 0,
      eventType: "ITEM_PURCHASED",
      timestampMs: 70_000,
      actorParticipantId: 1,
      assistants: { participantIds: [] },
      itemId: 1001,
      normalizationVersion: "normalized-timeline-v1.0.0",
    });
    await db.insert(normalizedItemPaths).values({
      matchId: match!.id,
      participantId: 1,
      purchases: [{ timestampMs: 70_000, itemId: 1001 }],
      normalizationVersion: "normalized-timeline-v1.0.0",
    });

    expect(await db.select().from(normalizedMatches)).toHaveLength(1);
    expect(await db.select().from(normalizedMatchParticipants)).toHaveLength(1);
    expect(await db.select().from(normalizedTimelineEvents)).toHaveLength(1);
    expect(await db.select().from(normalizedItemPaths)).toHaveLength(1);
  });
});
