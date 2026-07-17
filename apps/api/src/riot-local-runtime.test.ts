import type { Queue } from "bullmq";
import type { DatabaseRuntime } from "@summonstats/database";
import type IORedis from "ioredis";
import { describe, expect, it, vi } from "vitest";

import {
  createLocalRiotApiRuntime,
  readLocalRiotApiConfig,
} from "./riot-local-runtime.js";

describe("local Riot API runtime configuration", () => {
  it("defaults to a credential-free disabled mode", () => {
    expect(readLocalRiotApiConfig({})).toEqual({
      mode: "disabled",
      listenHost: "0.0.0.0",
    });
  });

  it("accepts local development only on loopback dependencies", () => {
    expect(
      readLocalRiotApiConfig({
        RIOT_DATA_MODE: "local_development",
        NODE_ENV: "development",
        API_HOST: "127.0.0.1",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        REDIS_URL: "redis://localhost:6379/0",
      }),
    ).toEqual({
      mode: "local_development",
      listenHost: "127.0.0.1",
      databaseUrl: "postgresql://localhost:5432/summonstats",
      redisUrl: "redis://localhost:6379/0",
    });
  });

  it("rejects production, non-loopback binding, and remote Redis", () => {
    const base = {
      RIOT_DATA_MODE: "local_development",
      DATABASE_URL: "postgresql://localhost:5432/summonstats",
      REDIS_URL: "redis://localhost:6379/0",
    };
    expect(() =>
      readLocalRiotApiConfig({ ...base, NODE_ENV: "production" }),
    ).toThrow(/forbidden/);
    expect(() =>
      readLocalRiotApiConfig({
        ...base,
        NODE_ENV: "development",
        API_HOST: "0.0.0.0",
      }),
    ).toThrow(/127\.0\.0\.1/);
    expect(() =>
      readLocalRiotApiConfig({
        ...base,
        NODE_ENV: "development",
        REDIS_URL: "redis://cache.example.com:6379/0",
      }),
    ).toThrow(/loopback/);
  });

  it("lets BullMQ own its Redis connection lifecycle without double connect", async () => {
    const connect = vi.fn();
    const quit = vi.fn(() => Promise.resolve("OK"));
    const waitUntilReady = vi.fn(() => Promise.resolve({}));
    const closeQueue = vi.fn(() => Promise.resolve());
    const closeDatabase = vi.fn(() => Promise.resolve());
    const runtime = createLocalRiotApiRuntime(
      {
        RIOT_DATA_MODE: "local_development",
        NODE_ENV: "development",
        API_HOST: "127.0.0.1",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        REDIS_URL: "redis://localhost:6379/0",
      },
      {
        createDatabase: () =>
          ({ db: {}, close: closeDatabase }) as unknown as DatabaseRuntime,
        createRedis: () => ({ connect, quit }) as unknown as IORedis,
        createQueue: () =>
          ({
            add: vi.fn(),
            waitUntilReady,
            close: closeQueue,
          }) as unknown as Pick<Queue, "add" | "waitUntilReady" | "close">,
      },
    );

    await runtime.start();
    expect(connect).not.toHaveBeenCalled();
    expect(waitUntilReady).toHaveBeenCalledOnce();

    await runtime.close();
    expect(closeQueue).toHaveBeenCalledOnce();
    expect(quit).toHaveBeenCalledOnce();
    expect(closeDatabase).toHaveBeenCalledOnce();
  });
});
