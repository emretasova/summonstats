import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import type { SummonStatsDatabase } from "./client";
import {
  createJobExecutionRepository,
  JobExecutionLeaseLostError,
} from "./job-execution-repository";
import { deadLetters, jobRuns } from "./schema";

const openClients: PGlite[] = [];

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

const base = {
  queue: "interactive" as const,
  jobType: "player.resolve",
  idempotencyKey: "a".repeat(64),
  trigger: "interactive" as const,
  priority: 10,
  subjectRef: "lookup-scope",
  methodVersion: "riot-ingestion-v1.0.0",
  maxAttempts: 5,
};

describe("durable job execution repository", () => {
  it("prepares one opaque status and suppresses duplicate deliveries", async () => {
    const { raw, db } = await setup();
    const repository = createJobExecutionRepository(db, {
      now: () => new Date("2030-07-16T12:00:00.000Z"),
      tokenSource: () => "lease_token_abcdefghijklmnopqrstuvwxyz0123456789",
    });
    const first = await repository.prepare(base);
    const second = await repository.prepare(base);
    expect(first).toMatchObject({
      statusId: expect.stringMatching(/^sts_/),
      state: "queued",
    });
    expect(second).toEqual({ ...first, state: "existing" });
    const claim = {
      queue: base.queue,
      jobType: base.jobType,
      idempotencyKey: base.idempotencyKey,
      methodVersion: base.methodVersion,
      attempt: 1,
      maxAttempts: 5,
    };
    await expect(repository.claim(claim)).resolves.toBe("claimed");
    await expect(repository.claim(claim)).resolves.toBe("duplicate");
    await repository.markSucceeded(base.idempotencyKey);
    await expect(repository.claim(claim)).resolves.toBe("duplicate");
    expect(await raw.select().from(jobRuns)).toHaveLength(1);
  });

  it("moves only an exhausted, safely fingerprinted failure to DLQ", async () => {
    const { raw, db } = await setup();
    const repository = createJobExecutionRepository(db, {
      now: () => new Date("2030-07-16T12:00:00.000Z"),
      tokenSource: () => "lease_token_abcdefghijklmnopqrstuvwxyz0123456789",
    });
    const prepared = {
      ...base,
      idempotencyKey: "b".repeat(64),
      maxAttempts: 1,
    };
    await repository.prepare(prepared);
    await repository.claim({
      queue: prepared.queue,
      jobType: prepared.jobType,
      idempotencyKey: prepared.idempotencyKey,
      methodVersion: prepared.methodVersion,
      attempt: 1,
      maxAttempts: 1,
    });
    const failure = {
      code: "worker_task_failed" as const,
      fingerprint: "c".repeat(64),
    };
    await repository.markFailed(prepared.idempotencyKey, failure);
    await repository.moveToDeadLetter(prepared.idempotencyKey, failure);
    expect(await raw.select().from(deadLetters)).toHaveLength(1);
    expect((await raw.select().from(jobRuns))[0]?.status).toBe("dead_lettered");
    await expect(
      repository.moveToDeadLetter(prepared.idempotencyKey, failure),
    ).rejects.toBeInstanceOf(JobExecutionLeaseLostError);
  });

  it("detects idempotency collisions instead of reusing different work", async () => {
    const { db } = await setup();
    const repository = createJobExecutionRepository(db);
    await repository.prepare(base);
    await expect(
      repository.prepare({ ...base, jobType: "player.refresh" }),
    ).rejects.toThrow(/collision/);
  });
});
