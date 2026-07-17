import type { Worker } from "bullmq";
import type { DatabaseRuntime } from "@summonstats/database";
import type IORedis from "ioredis";
import { RiotBudgetExceededError } from "@summonstats/riot-api-client";
import { describe, expect, it, vi } from "vitest";

import {
  createLocalRiotWorkerRuntime,
  readLocalRiotWorkerConfig,
  riotAwareBackoffStrategy,
} from "./riot-local-runtime.js";

const valid = {
  RIOT_DATA_MODE: "local_development",
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://localhost:5432/summonstats",
  REDIS_URL: "redis://127.0.0.1:6379/0",
  RIOT_API_KEY: "RGAPI-local-development-key",
  RIOT_IDENTITY_CURRENT_KEY_VERSION: "1",
  RIOT_IDENTITY_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
  RIOT_IDENTITY_LOOKUP_KEY: Buffer.alloc(32, 2).toString("base64"),
};

describe("local Riot worker runtime configuration", () => {
  it("delays rate-budget retries until the distributed window reopens", () => {
    expect(
      riotAwareBackoffStrategy(
        1,
        "riot-aware",
        new RiotBudgetExceededError(87_500),
      ),
    ).toBe(87_750);
    expect(
      riotAwareBackoffStrategy(3, "riot-aware", new Error("upstream")),
    ).toBe(4_000);
    expect(() =>
      riotAwareBackoffStrategy(1, "unknown", new Error("upstream")),
    ).toThrow(/Unsupported/);
  });

  it("is disabled without credentials by default", () => {
    expect(readLocalRiotWorkerConfig({})).toEqual({ mode: "disabled" });
  });

  it("parses a bounded loopback-only developer setup", () => {
    expect(readLocalRiotWorkerConfig(valid, "C:\\workspace")).toMatchObject({
      mode: "local_development",
      matchCount: 20,
      dataDragonVersion: null,
      redisUrl: "redis://127.0.0.1:6379/0",
      rawStoragePath: expect.stringContaining(".local-data"),
    });
  });

  it("rejects production, remote Redis, and incomplete keyrings", () => {
    expect(() =>
      readLocalRiotWorkerConfig({ ...valid, NODE_ENV: "production" }),
    ).toThrow(/forbidden/);
    expect(() =>
      readLocalRiotWorkerConfig({
        ...valid,
        REDIS_URL: "rediss://cache.example.com:6379/0",
      }),
    ).toThrow(/loopback/);
    expect(() =>
      readLocalRiotWorkerConfig({
        ...valid,
        RIOT_IDENTITY_LOOKUP_KEY: "",
      }),
    ).toThrow(/required/);
  });

  it("connects only the independent budget client before BullMQ readiness", async () => {
    const processorConnect = vi.fn();
    const budgetConnect = vi.fn(() => Promise.resolve());
    const processorDisconnect = vi.fn();
    const budgetDisconnect = vi.fn();
    const connections = [
      {
        connect: processorConnect,
        disconnect: processorDisconnect,
      },
      { connect: budgetConnect, disconnect: budgetDisconnect },
    ] as unknown as IORedis[];
    const run = vi.fn(() => Promise.resolve());
    const waitUntilReady = vi.fn(() => Promise.resolve({}));
    const closeWorker = vi.fn(() => Promise.resolve());
    const closeDatabase = vi.fn(() => Promise.resolve());
    const ensureRawStorage = vi.fn(() => Promise.resolve());
    const runtime = createLocalRiotWorkerRuntime(valid, {
      createDatabase: () =>
        ({ db: {}, close: closeDatabase }) as unknown as DatabaseRuntime,
      createRedis: () => connections.shift()!,
      createWorker: () =>
        ({
          on: vi.fn(),
          run,
          waitUntilReady,
          close: closeWorker,
        }) as unknown as Pick<
          Worker,
          "on" | "run" | "waitUntilReady" | "close"
        >,
      ensureRawStorage,
    });

    await runtime.start();
    expect(processorConnect).not.toHaveBeenCalled();
    expect(budgetConnect).toHaveBeenCalledOnce();
    expect(run).toHaveBeenCalledOnce();
    expect(waitUntilReady).toHaveBeenCalledOnce();
    expect(ensureRawStorage).toHaveBeenCalledOnce();

    await runtime.close();
    expect(closeWorker).toHaveBeenCalledOnce();
    expect(processorDisconnect).toHaveBeenCalledWith(false);
    expect(budgetDisconnect).toHaveBeenCalledWith(false);
    expect(closeDatabase).toHaveBeenCalledOnce();
  });
});
