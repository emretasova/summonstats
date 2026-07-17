import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import type { SummonStatsDatabase } from "./client";
import { createRiotDeletionRepository } from "./riot-deletion-repository";
import {
  auditLogs,
  deletionRequests,
  jobRuns,
  rankSnapshots,
  riotAccounts,
  riotPlatformAccounts,
  suppressionTombstones,
} from "./schema";

const openClients: PGlite[] = [];

async function createTestDatabase() {
  const client = new PGlite();
  openClients.push(client);
  const db = drizzle({ client });
  await migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  return {
    db,
    repository: createRiotDeletionRepository(
      db as unknown as SummonStatsDatabase,
    ),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

describe("verified Riot deletion lifecycle", () => {
  it("suppresses first, purges direct identity facts, and completes after rebuild evidence", async () => {
    const { db, repository } = await createTestDatabase();
    const now = new Date("2026-07-15T13:00:00.000Z");
    const lookupHash = "a".repeat(64);
    const [account] = await db
      .insert(riotAccounts)
      .values({
        publicId: "ply_riot_delete_01",
        puuidCiphertext: "ciphertext:riot-delete",
        puuidLookupHash: lookupHash,
        puuidKeyVersion: 1,
        currentGameName: "Delete Riot",
        currentTagLine: "EUW",
        identityRefreshedAt: now,
      })
      .returning();
    const [platform] = await db
      .insert(riotPlatformAccounts)
      .values({
        riotAccountId: account!.id,
        platform: "EUW1",
        lastResolvedAt: now,
      })
      .returning();
    await db.insert(rankSnapshots).values({
      platformAccountId: platform!.id,
      tier: "MASTER",
      division: "I",
      leaguePoints: 100,
      wins: 50,
      losses: 40,
      observedAt: now,
      sourceVersion: "fixture-v1",
    });

    const result = await repository.executeVerifiedDeletion({
      subjectLookupHash: lookupHash,
      requestSource: "riot_gdpr",
      verificationReference: "riot-gdpr-case:12345",
      now,
    });
    expect(result).toMatchObject({
      requestId: expect.stringMatching(/^drq_/),
      state: "rebuilding",
      suppressed: true,
      rebuildScheduled: true,
    });
    await expect(repository.isSuppressed(lookupHash)).resolves.toBe(true);
    await expect(db.select().from(riotAccounts)).resolves.toHaveLength(0);
    await expect(db.select().from(riotPlatformAccounts)).resolves.toHaveLength(
      0,
    );
    await expect(db.select().from(rankSnapshots)).resolves.toHaveLength(0);
    await expect(db.select().from(suppressionTombstones)).resolves.toHaveLength(
      1,
    );
    const [rebuild] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.sourceBudgetKey, result.requestId));
    expect(rebuild).toMatchObject({
      jobType: "privacy.projection-rebuild",
      subjectRef: "ply_riot_delete_01",
      status: "queued",
    });
    await expect(
      repository.executeVerifiedDeletion({
        subjectLookupHash: lookupHash,
        requestSource: "riot_gdpr",
        verificationReference: "riot-gdpr-case:12345",
        now,
      }),
    ).resolves.toEqual(result);
    await db
      .update(jobRuns)
      .set({ status: "succeeded", finishedAt: now })
      .where(eq(jobRuns.id, rebuild!.id));
    await repository.completeRebuild(result.requestId, now);
    const [completed] = await db
      .select()
      .from(deletionRequests)
      .where(eq(deletionRequests.publicId, result.requestId));
    expect(completed).toMatchObject({ status: "completed", completedAt: now });
    await expect(db.select().from(auditLogs)).resolves.toHaveLength(2);
  });

  it("still tombstones a verified subject that has no retained account row", async () => {
    const { db, repository } = await createTestDatabase();
    const result = await repository.executeVerifiedDeletion({
      subjectLookupHash: "b".repeat(64),
      requestSource: "verified_owner_request",
      verificationReference: "verified-owner:12345",
      now: new Date("2026-07-15T13:00:00.000Z"),
    });
    expect(result).toMatchObject({
      state: "completed",
      suppressed: true,
      rebuildScheduled: false,
    });
    await expect(db.select().from(suppressionTombstones)).resolves.toHaveLength(
      1,
    );
  });
});
