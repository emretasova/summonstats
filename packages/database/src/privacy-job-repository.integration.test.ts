import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import type { SummonStatsDatabase } from "./client";
import {
  AccountPrivacyJobLeaseLostError,
  createAccountPrivacyJobRepository,
} from "./privacy-job-repository";
import {
  accountPrivacyRequests,
  applicationUsers,
  deadLetters,
  jobRuns,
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
    repository: createAccountPrivacyJobRepository(
      db as unknown as SummonStatsDatabase,
    ),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

async function insertPrivacyJob(
  db: Awaited<ReturnType<typeof createTestDatabase>>["db"],
  input: {
    requestId: string;
    requestType: "export" | "delete";
    maxAttempts?: number;
  },
) {
  const queuedAt = new Date("2026-07-15T00:00:00.000Z");
  const [user] = await db
    .insert(applicationUsers)
    .values({
      email: `${input.requestId.toLowerCase()}@example.com`,
      lifecycleState:
        input.requestType === "delete" ? "deletion_requested" : "active",
    })
    .returning();
  const [request] = await db
    .insert(accountPrivacyRequests)
    .values({
      publicId: input.requestId,
      userId: user!.id,
      requestType: input.requestType,
      idempotencyKey: input.requestType.repeat(64).slice(0, 64),
      requestedAt: queuedAt,
      updatedAt: queuedAt,
    })
    .returning();
  const [job] = await db
    .insert(jobRuns)
    .values({
      queue: "maintenance",
      jobType: `account.${input.requestType}`,
      idempotencyKey: `${input.requestType === "export" ? "e" : "d"}`.repeat(
        64,
      ),
      trigger: "account_privacy",
      priority: 50,
      subjectRef: input.requestId,
      methodVersion: "account-privacy-v1",
      maxAttempts: input.maxAttempts ?? 5,
      queuedAt,
      availableAt: queuedAt,
      dispatchedAt: queuedAt,
      bullJobId: `ss-${(input.requestType === "export" ? "e" : "d").repeat(64)}`,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    })
    .returning();
  return { user: user!, request: request!, job: job! };
}

describe("durable account privacy jobs", () => {
  it("fences completion and recovers a stale lease without storing its token", async () => {
    const { db, repository } = await createTestDatabase();
    const fixture = await insertPrivacyJob(db, {
      requestId: "prq_durable_export_01",
      requestType: "export",
    });
    const start = new Date("2026-07-15T00:00:00.000Z");
    const first = await repository.claim(fixture.request.publicId, {
      now: start,
      leaseSeconds: 30,
    });
    expect(first.state).toBe("claimed");
    if (first.state !== "claimed") throw new Error("Expected first claim.");

    const [running] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    expect(running).toMatchObject({ status: "running", attempt: 1 });
    expect(running!.leaseTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(running!.leaseTokenHash).not.toBe(first.request.leaseToken);
    await expect(
      repository.claim(fixture.request.publicId, {
        now: new Date("2026-07-15T00:00:10.000Z"),
      }),
    ).resolves.toEqual({ state: "busy" });

    const replacement = await repository.claim(fixture.request.publicId, {
      now: new Date("2026-07-15T00:00:31.000Z"),
      leaseSeconds: 30,
    });
    expect(replacement.state).toBe("claimed");
    if (replacement.state !== "claimed") {
      throw new Error("Expected replacement claim.");
    }
    expect(replacement.request.attempt).toBe(2);
    expect(replacement.request.leaseToken).not.toBe(first.request.leaseToken);

    await expect(
      repository.completeExport(
        first.request,
        {
          objectKey: "account-exports/stale.json.gz",
          expiresAt: new Date("2026-07-16T00:00:00.000Z"),
          contentSha256: "a".repeat(64),
          byteLength: 128,
          keyVersion: 1,
        },
        new Date("2026-07-15T00:00:32.000Z"),
      ),
    ).rejects.toBeInstanceOf(AccountPrivacyJobLeaseLostError);

    await repository.completeExport(
      replacement.request,
      {
        objectKey: "account-exports/current.json.gz",
        expiresAt: new Date("2026-07-16T00:00:00.000Z"),
        contentSha256: "a".repeat(64),
        byteLength: 128,
        keyVersion: 1,
      },
      new Date("2026-07-15T00:00:32.000Z"),
    );
    const [completedJob] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    const [completedRequest] = await db
      .select()
      .from(accountPrivacyRequests)
      .where(eq(accountPrivacyRequests.id, fixture.request.id));
    expect(completedJob).toMatchObject({
      status: "succeeded",
      attempt: 2,
      leaseExpiresAt: null,
      leaseTokenHash: null,
    });
    expect(completedRequest).toMatchObject({
      status: "completed",
      exportObjectKey: "account-exports/current.json.gz",
    });
  });

  it("schedules bounded retries and dead-letters only the final attempt", async () => {
    const { db, repository } = await createTestDatabase();
    const fixture = await insertPrivacyJob(db, {
      requestId: "prq_durable_export_02",
      requestType: "export",
      maxAttempts: 2,
    });
    const failure = {
      safeErrorCode: "account_privacy_task_failed" as const,
      errorFingerprint: "f".repeat(64),
    };
    const first = await repository.claim(fixture.request.publicId, {
      now: new Date("2026-07-15T01:00:00.000Z"),
    });
    if (first.state !== "claimed") throw new Error("Expected first claim.");
    await expect(
      repository.markFailed(
        first.request,
        failure,
        new Date("2026-07-15T01:00:01.000Z"),
      ),
    ).resolves.toEqual({
      state: "retry_scheduled",
      availableAt: new Date("2026-07-15T01:00:02.000Z"),
    });
    await expect(
      repository.claim(fixture.request.publicId, {
        now: new Date("2026-07-15T01:00:01.500Z"),
      }),
    ).resolves.toEqual({ state: "busy" });

    const final = await repository.claim(fixture.request.publicId, {
      now: new Date("2026-07-15T01:00:02.000Z"),
    });
    if (final.state !== "claimed") throw new Error("Expected final claim.");
    expect(final.request.attempt).toBe(2);
    await expect(
      repository.markFailed(
        final.request,
        failure,
        new Date("2026-07-15T01:00:03.000Z"),
      ),
    ).resolves.toEqual({ state: "dead_lettered" });

    const [failedJob] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    const [failedRequest] = await db
      .select()
      .from(accountPrivacyRequests)
      .where(eq(accountPrivacyRequests.id, fixture.request.id));
    expect(failedJob).toMatchObject({
      status: "dead_lettered",
      attempt: 2,
      safeErrorCode: "account_privacy_task_failed",
    });
    expect(failedRequest).toMatchObject({ status: "failed" });
    await expect(db.select().from(deadLetters)).resolves.toHaveLength(1);
  });

  it("marks the tombstoned application-user row deleted only after completion", async () => {
    const { db, repository } = await createTestDatabase();
    const fixture = await insertPrivacyJob(db, {
      requestId: "prq_durable_delete_01",
      requestType: "delete",
    });
    const claim = await repository.claim(fixture.request.publicId, {
      now: new Date("2026-07-15T02:00:00.000Z"),
    });
    if (claim.state !== "claimed") throw new Error("Expected deletion claim.");

    await repository.completeDeletion(
      claim.request,
      new Date("2026-07-15T02:00:01.000Z"),
    );
    const [user] = await db
      .select()
      .from(applicationUsers)
      .where(eq(applicationUsers.id, fixture.user.id));
    expect(user).toMatchObject({
      lifecycleState: "deleted",
      deletedAt: new Date("2026-07-15T02:00:01.000Z"),
    });
  });
});
