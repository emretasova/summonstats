import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import type { SummonStatsDatabase } from "./client";
import {
  AccountPrivacyDispatchLeaseLostError,
  createAccountPrivacyDispatchRepository,
} from "./privacy-dispatch-repository";
import { createAccountPrivacyJobRepository } from "./privacy-job-repository";
import {
  accountPrivacyRequests,
  applicationUsers,
  deadLetters,
  jobRuns,
} from "./schema";

const openClients: PGlite[] = [];
const queuedAt = new Date("2026-07-15T00:00:00.000Z");

async function createTestDatabase() {
  const client = new PGlite();
  openClients.push(client);
  const db = drizzle({ client });
  await migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  const typed = db as unknown as SummonStatsDatabase;
  return {
    db,
    dispatchRepository: createAccountPrivacyDispatchRepository(typed),
    jobRepository: createAccountPrivacyJobRepository(typed),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

async function insertPendingDispatch(
  db: Awaited<ReturnType<typeof createTestDatabase>>["db"],
  input: { requestId: string; dispatchMaxAttempts?: number },
) {
  const [user] = await db
    .insert(applicationUsers)
    .values({ email: `${input.requestId}@example.com` })
    .returning();
  const [request] = await db
    .insert(accountPrivacyRequests)
    .values({
      publicId: input.requestId,
      userId: user!.id,
      requestType: "export",
      idempotencyKey: "a".repeat(64),
      requestedAt: queuedAt,
      updatedAt: queuedAt,
    })
    .returning();
  const [job] = await db
    .insert(jobRuns)
    .values({
      queue: "maintenance",
      jobType: "account.export",
      idempotencyKey: "a".repeat(64),
      trigger: "account_privacy",
      priority: 50,
      subjectRef: input.requestId,
      methodVersion: "account-privacy-v1",
      queuedAt,
      availableAt: queuedAt,
      dispatchAvailableAt: queuedAt,
      dispatchMaxAttempts: input.dispatchMaxAttempts ?? 10,
      createdAt: queuedAt,
      updatedAt: queuedAt,
    })
    .returning();
  return { request: request!, job: job! };
}

describe("durable account privacy dispatch", () => {
  it("lets an early consumer atomically acknowledge delivery before publisher ack", async () => {
    const { db, dispatchRepository, jobRepository } =
      await createTestDatabase();
    const fixture = await insertPendingDispatch(db, {
      requestId: "prq_dispatch_durable_early",
    });
    const dispatchClaim = await dispatchRepository.claimNext({
      now: queuedAt,
      leaseSeconds: 10,
    });
    expect(dispatchClaim).not.toBeNull();

    await expect(
      jobRepository.claim(fixture.request.publicId, {
        now: new Date("2026-07-15T00:00:01.000Z"),
        deliveryId: "a".repeat(64),
      }),
    ).resolves.toMatchObject({ state: "claimed" });
    const [received] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    expect(received).toMatchObject({
      status: "running",
      dispatchedAt: new Date("2026-07-15T00:00:01.000Z"),
      bullJobId: `ss-${"a".repeat(64)}`,
      dispatchLeaseExpiresAt: null,
      dispatchTokenHash: null,
    });
    await expect(
      dispatchRepository.markDispatched(
        dispatchClaim!,
        `ss-${"a".repeat(64)}`,
        new Date("2026-07-15T00:00:02.000Z"),
      ),
    ).resolves.toBeUndefined();
  });

  it("recovers a stale publisher, fences its acknowledgement, and gates execution", async () => {
    const { db, dispatchRepository, jobRepository } =
      await createTestDatabase();
    const fixture = await insertPendingDispatch(db, {
      requestId: "prq_dispatch_durable_01",
    });

    await expect(
      jobRepository.claim(fixture.request.publicId, { now: queuedAt }),
    ).resolves.toEqual({ state: "busy" });
    const first = await dispatchRepository.claimNext({
      now: queuedAt,
      leaseSeconds: 10,
    });
    expect(first).not.toBeNull();
    const [leased] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    expect(leased).toMatchObject({ dispatchAttempt: 1 });
    expect(leased!.dispatchTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(leased!.dispatchTokenHash).not.toBe(first!.dispatchToken);
    await expect(
      dispatchRepository.claimNext({
        now: new Date("2026-07-15T00:00:05.000Z"),
      }),
    ).resolves.toBeNull();

    const replacement = await dispatchRepository.claimNext({
      now: new Date("2026-07-15T00:00:11.000Z"),
      leaseSeconds: 10,
    });
    expect(replacement).toMatchObject({ attempt: 2 });
    await expect(
      dispatchRepository.markDispatched(
        first!,
        `ss-${"a".repeat(64)}`,
        new Date("2026-07-15T00:00:12.000Z"),
      ),
    ).rejects.toBeInstanceOf(AccountPrivacyDispatchLeaseLostError);

    await dispatchRepository.markDispatched(
      replacement!,
      `ss-${"a".repeat(64)}`,
      new Date("2026-07-15T00:00:12.000Z"),
    );
    const [dispatched] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    expect(dispatched).toMatchObject({
      dispatchAttempt: 2,
      bullJobId: `ss-${"a".repeat(64)}`,
      dispatchTokenHash: null,
      dispatchLeaseExpiresAt: null,
    });
    await expect(
      jobRepository.claim(fixture.request.publicId, {
        now: new Date("2026-07-15T00:00:13.000Z"),
      }),
    ).resolves.toMatchObject({ state: "claimed" });
  });

  it("persists dispatch backoff and dead-letters only after exhaustion", async () => {
    const { db, dispatchRepository } = await createTestDatabase();
    const fixture = await insertPendingDispatch(db, {
      requestId: "prq_dispatch_durable_02",
      dispatchMaxAttempts: 2,
    });
    const failure = {
      safeErrorCode: "account_privacy_dispatch_failed" as const,
      errorFingerprint: "b".repeat(64),
    };
    const first = await dispatchRepository.claimNext({ now: queuedAt });
    expect(first).not.toBeNull();
    await expect(
      dispatchRepository.markFailed(
        first!,
        failure,
        new Date("2026-07-15T00:00:01.000Z"),
      ),
    ).resolves.toEqual({
      state: "retry_scheduled",
      availableAt: new Date("2026-07-15T00:00:02.000Z"),
    });
    await expect(
      dispatchRepository.claimNext({
        now: new Date("2026-07-15T00:00:01.500Z"),
      }),
    ).resolves.toBeNull();

    const final = await dispatchRepository.claimNext({
      now: new Date("2026-07-15T00:00:02.000Z"),
    });
    expect(final).toMatchObject({ attempt: 2 });
    await expect(
      dispatchRepository.markFailed(
        final!,
        failure,
        new Date("2026-07-15T00:00:03.000Z"),
      ),
    ).resolves.toEqual({ state: "dead_lettered" });

    const [job] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.id, fixture.job.id));
    const [request] = await db
      .select()
      .from(accountPrivacyRequests)
      .where(eq(accountPrivacyRequests.id, fixture.request.id));
    expect(job).toMatchObject({
      status: "dead_lettered",
      dispatchAttempt: 2,
      dispatchSafeErrorCode: "account_privacy_dispatch_failed",
    });
    expect(request).toMatchObject({ status: "failed" });
    await expect(db.select().from(deadLetters)).resolves.toHaveLength(1);
  });
});
