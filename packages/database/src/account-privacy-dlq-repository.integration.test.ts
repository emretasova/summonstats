import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import {
  AccountPrivacyDeadLetterAlreadyResolvedError,
  AccountPrivacyDeadLetterForbiddenError,
  createAccountPrivacyDeadLetterRepository,
} from "./account-privacy-dlq-repository";
import type { SummonStatsDatabase } from "./client";
import {
  accountPrivacyRequests,
  applicationUsers,
  auditLogs,
  deadLetters,
  jobRuns,
  roleGrants,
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
    repository: createAccountPrivacyDeadLetterRepository(
      db as unknown as SummonStatsDatabase,
    ),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

describe("authorized account privacy DLQ replay", () => {
  it("requires an active admin and atomically creates one audited replay", async () => {
    const { db, repository } = await createTestDatabase();
    const now = new Date("2026-07-15T12:00:00.000Z");
    const [admin, ordinary, subject] = await db
      .insert(applicationUsers)
      .values([
        { publicId: "usr_replay_admin_01", email: "admin@example.com" },
        { publicId: "usr_replay_user_01", email: "user@example.com" },
        { publicId: "usr_replay_subject_01", email: "subject@example.com" },
      ])
      .returning();
    await db.insert(roleGrants).values({
      userId: admin!.id,
      role: "admin",
      grantedByActorRef: "bootstrap",
    });
    await db.insert(accountPrivacyRequests).values({
      publicId: "prq_replay_fixture_01",
      userId: subject!.id,
      requestType: "export",
      status: "failed",
      idempotencyKey: "4".repeat(64),
      safeErrorCode: "account_privacy_task_failed",
    });
    const [job] = await db
      .insert(jobRuns)
      .values({
        queue: "maintenance",
        jobType: "account.export",
        idempotencyKey: "4".repeat(64),
        trigger: "account_privacy",
        priority: 50,
        subjectRef: "prq_replay_fixture_01",
        methodVersion: "account-privacy-v1",
        attempt: 5,
        status: "dead_lettered",
        safeErrorCode: "account_privacy_task_failed",
        errorFingerprint: "5".repeat(64),
        finishedAt: now,
      })
      .returning();
    const [deadLetter] = await db
      .insert(deadLetters)
      .values({
        publicId: "dlq_replay_fixture_01",
        jobRunId: job!.id,
        terminalCategory: "account_privacy_exhausted",
        attempts: 5,
        safeErrorCode: "account_privacy_task_failed",
        errorFingerprint: "5".repeat(64),
      })
      .returning();

    await expect(
      repository.replay({
        deadLetterId: deadLetter!.publicId,
        actorUserId: ordinary!.id,
        reason: "operator_retry_after_fix",
        now,
      }),
    ).rejects.toBeInstanceOf(AccountPrivacyDeadLetterForbiddenError);
    const result = await repository.replay({
      deadLetterId: deadLetter!.publicId,
      actorUserId: admin!.id,
      reason: "operator_retry_after_fix",
      now,
    });
    expect(result).toMatchObject({
      deadLetterId: deadLetter!.publicId,
      requestId: "prq_replay_fixture_01",
    });
    const [resolved] = await db
      .select()
      .from(deadLetters)
      .where(eq(deadLetters.id, deadLetter!.id));
    expect(resolved).toMatchObject({
      resolved: true,
      replayJobRunId: result.replayJobRunId,
    });
    const [request] = await db
      .select()
      .from(accountPrivacyRequests)
      .where(eq(accountPrivacyRequests.publicId, "prq_replay_fixture_01"));
    expect(request).toMatchObject({ status: "requested", safeErrorCode: null });
    await expect(db.select().from(auditLogs)).resolves.toHaveLength(1);
    await expect(
      repository.replay({
        deadLetterId: deadLetter!.publicId,
        actorUserId: admin!.id,
        reason: "operator_retry_after_fix",
        now,
      }),
    ).rejects.toBeInstanceOf(AccountPrivacyDeadLetterAlreadyResolvedError);
  });
});
