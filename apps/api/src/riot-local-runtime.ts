import { createHash } from "node:crypto";

import { Queue } from "bullmq";
import {
  createDatabaseRuntime,
  createJobExecutionRepository,
  createPublicRiotReadRepository,
  parseDatabaseUrl,
  type DatabaseRuntime,
} from "@summonstats/database";
import {
  RIOT_INGESTION_METHOD_VERSION,
  type PlayerResolveRequest,
} from "@summonstats/contracts";
import IORedis from "ioredis";

import type { BuildAppOptions } from "./app.js";
import { PublicResourceNotFoundError } from "./data-boundaries.js";
import { PublicAnalyticsNotFoundError } from "./public-analytics-boundaries.js";

type Environment = Record<string, string | undefined>;

export type LocalRiotApiConfig =
  | { mode: "disabled"; listenHost: string }
  | {
      mode: "local_development";
      listenHost: "127.0.0.1";
      databaseUrl: string;
      redisUrl: string;
    };

function required(env: Environment, name: string) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is required in local Riot data mode.`);
  return value;
}

function parseLocalRedisUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("REDIS_URL must be an absolute Redis URL.");
  }
  if (
    url.protocol !== "redis:" ||
    !new Set(["127.0.0.1", "localhost", "::1"]).has(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== "" &&
      url.pathname !== "/" &&
      !/^\/\d+$/.test(url.pathname))
  ) {
    throw new Error(
      "Local Riot mode requires an unauthenticated loopback redis:// URL.",
    );
  }
  return value;
}

export function readLocalRiotApiConfig(
  env: Environment = process.env,
): LocalRiotApiConfig {
  const mode = env.RIOT_DATA_MODE?.trim() || "disabled";
  if (mode === "disabled") {
    const listenHost = env.API_HOST?.trim() || "0.0.0.0";
    if (!/^[A-Za-z0-9:.-]{2,255}$/.test(listenHost)) {
      throw new Error("API_HOST is invalid.");
    }
    return { mode, listenHost };
  }
  if (mode !== "local_development") {
    throw new Error("RIOT_DATA_MODE must be disabled or local_development.");
  }
  if (env.NODE_ENV === "production") {
    throw new Error(
      "local_development Riot data mode is forbidden in production.",
    );
  }
  if (env.API_HOST && env.API_HOST.trim() !== "127.0.0.1") {
    throw new Error("Local Riot data mode may bind only to 127.0.0.1.");
  }
  return {
    mode,
    listenHost: "127.0.0.1",
    databaseUrl: parseDatabaseUrl(required(env, "DATABASE_URL")),
    redisUrl: parseLocalRedisUrl(required(env, "REDIS_URL")),
  };
}

function identity(parts: readonly string[], now: Date) {
  const bucket = Math.floor(now.getTime() / (15 * 60_000));
  return createHash("sha256")
    .update(JSON.stringify([...parts, bucket, RIOT_INGESTION_METHOD_VERSION]))
    .digest("hex");
}

export interface LocalRiotApiRuntimeDependencies {
  createDatabase?: (url: string) => DatabaseRuntime;
  createRedis?: (url: string) => IORedis;
  createQueue?: (
    connection: IORedis,
  ) => Pick<Queue, "add" | "waitUntilReady" | "close">;
  now?: () => Date;
}

export function createLocalRiotApiRuntime(
  env: Environment = process.env,
  dependencies: LocalRiotApiRuntimeDependencies = {},
): {
  config: LocalRiotApiConfig;
  options: BuildAppOptions;
  start(): Promise<void>;
  close(): Promise<void>;
} {
  const config = readLocalRiotApiConfig(env);
  if (config.mode === "disabled") {
    return {
      config,
      options: {},
      start: async () => undefined,
      close: async () => undefined,
    };
  }
  const now = dependencies.now ?? (() => new Date());
  const database = (dependencies.createDatabase ?? createDatabaseRuntime)(
    config.databaseUrl,
  );
  const redis = (
    dependencies.createRedis ??
    ((url: string) =>
      new IORedis(url, {
        lazyConnect: true,
        enableReadyCheck: true,
        maxRetriesPerRequest: null,
      }))
  )(config.redisUrl);
  const queue = (
    dependencies.createQueue ??
    ((connection: IORedis) =>
      new Queue("interactive", {
        connection,
        prefix: "summonstats",
      }))
  )(redis);
  const jobs = createJobExecutionRepository(database.db);
  const reads = createPublicRiotReadRepository(database.db);

  async function enqueue(input: {
    jobType: "player.resolve" | "player.refresh";
    idempotencyKey: string;
    subjectRef: string;
    data: Record<string, unknown>;
  }) {
    const prepared = await jobs.prepare({
      queue: "interactive",
      jobType: input.jobType,
      idempotencyKey: input.idempotencyKey,
      trigger: "interactive",
      priority: 10,
      subjectRef: input.subjectRef,
      methodVersion: RIOT_INGESTION_METHOD_VERSION,
      maxAttempts: 5,
    });
    await queue.add(
      input.jobType,
      {
        ...input.data,
        statusId: prepared.statusId,
        idempotencyKey: prepared.idempotencyKey,
        methodVersion: RIOT_INGESTION_METHOD_VERSION,
      },
      {
        jobId: `ss-${prepared.idempotencyKey}`,
        attempts: 5,
        backoff: { type: "riot-aware", delay: 1_000 },
        priority: 10,
        removeOnComplete: { age: 86_400, count: 5_000 },
        removeOnFail: false,
      },
    );
    return {
      statusId: prepared.statusId,
      state: "queued" as const,
      requestedAt: now().toISOString(),
    };
  }

  return {
    config,
    options: {
      dataMode: "local_development",
      playerResolutionQueue: {
        enqueue(request: PlayerResolveRequest) {
          const requestedAt = now();
          return enqueue({
            jobType: "player.resolve",
            idempotencyKey: identity(
              [request.platform, request.gameName, request.tagLine],
              requestedAt,
            ),
            subjectRef: createHash("sha256")
              .update(
                JSON.stringify([
                  request.platform,
                  request.gameName,
                  request.tagLine,
                ]),
              )
              .digest("hex"),
            data: request,
          });
        },
      },
      playerRefreshQueue: {
        enqueue(playerId) {
          const requestedAt = now();
          return enqueue({
            jobType: "player.refresh",
            idempotencyKey: identity([playerId], requestedAt),
            subjectRef: playerId,
            data: { playerId },
          });
        },
      },
      playerReadStore: {
        async getByPublicId(playerId) {
          const player = await reads.getPlayer(playerId);
          if (!player) throw new PublicResourceNotFoundError("player");
          return player;
        },
      },
      refreshJobReadStore: {
        async getByStatusId(statusId) {
          const status = await reads.getRefreshStatus(statusId);
          if (!status) throw new PublicResourceNotFoundError("refresh_job");
          return status;
        },
      },
      publicAnalyticsReadStore: {
        async listPlayerMatches(input) {
          const result = await reads.listPlayerMatches(input);
          if (!result) throw new PublicResourceNotFoundError("player");
          return result;
        },
        async getMatch(matchId) {
          const result = await reads.getMatch(matchId);
          if (!result) throw new PublicAnalyticsNotFoundError("match");
          return result;
        },
        async getChampionRole(input) {
          const result = await reads.getChampionRole(input);
          if (!result) throw new PublicAnalyticsNotFoundError("champion_role");
          return result;
        },
        async getMatchup(input) {
          const result = await reads.getMatchup(input);
          if (!result) throw new PublicAnalyticsNotFoundError("matchup");
          return result;
        },
        listSpecialists: (input) => reads.listSpecialists(input),
        async getSpecialist(playerId) {
          const result = await reads.getSpecialist(playerId);
          if (!result) throw new PublicAnalyticsNotFoundError("specialist");
          return result;
        },
      },
    },
    async start() {
      await queue.waitUntilReady();
    },
    async close() {
      await queue.close();
      await redis.quit();
      await database.close();
    },
  };
}
