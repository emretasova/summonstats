import { describe, expect, it } from "vitest";

import {
  createJobIdentity,
  createPreparedJobIdentity,
  defaultJobOptions,
} from "./job-policy";
import { parseRedisUrl } from "./redis";

describe("worker infrastructure policy", () => {
  it("creates deterministic opaque BullMQ and database idempotency keys", () => {
    const input = {
      queue: "interactive" as const,
      jobType: "player.refresh",
      subjectScope: "restricted-source-identifier",
      sourceWindow: "2026-07-15T00:00:00Z/2026-07-15T02:00:00Z",
      methodVersion: "player-refresh-v1",
    };

    const first = createJobIdentity(input);
    const second = createJobIdentity(input);

    expect(first).toEqual(second);
    expect(first.idempotencyKey).toMatch(/^[a-f0-9]{64}$/);
    expect(first.bullJobId).toBe(`ss-${first.idempotencyKey}`);
    expect(JSON.stringify(first)).not.toContain(input.subjectScope);
  });

  it("defines capped retry and retention defaults", () => {
    expect(defaultJobOptions).toMatchObject({
      attempts: 5,
      backoff: { type: "exponential", delay: 1_000 },
      removeOnFail: false,
    });
  });

  it("fails closed on Redis configuration and requires TLS for remote production hosts", () => {
    expect(() => parseRedisUrl(undefined)).toThrow(/required/i);
    expect(() =>
      parseRedisUrl("redis://cache.example.com:6379/0", "production"),
    ).toThrow(/TLS/i);
    expect(
      parseRedisUrl(
        "rediss://user:secret@cache.example.com:6379/0",
        "production",
      ),
    ).toBe("rediss://user:secret@cache.example.com:6379/0");
    expect(parseRedisUrl("redis://localhost:6379/0", "production")).toBe(
      "redis://localhost:6379/0",
    );
  });

  it("derives one stable BullMQ ID from a prepared durable identity", () => {
    const idempotencyKey = "a".repeat(64);
    expect(createPreparedJobIdentity(idempotencyKey)).toEqual({
      idempotencyKey,
      bullJobId: `ss-${idempotencyKey}`,
    });
    expect(() => createPreparedJobIdentity("raw-request-id")).toThrow(
      /SHA-256/,
    );
  });
});
