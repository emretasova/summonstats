import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";

import { Worker, type BackoffStrategy, type Job, type Processor } from "bullmq";
import {
  createDatabaseRuntime,
  createJobExecutionRepository,
  createPublicAggregationRepository,
  createPublicRiotReadRepository,
  createRawRiotCaptureRepository,
  createRiotIngestionRepository,
  parseDatabaseUrl,
  type DatabaseRuntime,
} from "@summonstats/database";
import {
  createRestrictedIdentityProtector,
  parseRestrictedIdentityKeyring,
} from "@summonstats/privacy";
import {
  createRedisRiotBudgetStore,
  createRiotHttpClient,
  createRiotRateBudget,
  RiotBudgetExceededError,
} from "@summonstats/riot-api-client";

import { fetchOfficialDataDragonVersions } from "./data-dragon-version-source.js";
import { executeIdempotentJob } from "./executor.js";
import {
  createRiotNormalizationPort,
  createRiotPlayerRefreshProcessor,
  RIOT_INGESTION_VERSION,
  type PlayerRefreshIngestionInput,
} from "./riot-ingestion.js";
import { createRedisConnection, parseRedisUrl } from "./redis.js";

type Environment = Record<string, string | undefined>;

export const riotAwareBackoffStrategy: BackoffStrategy = (
  attemptsMade,
  type,
  error,
) => {
  if (type !== "riot-aware") {
    throw new Error("Unsupported local Riot backoff strategy.");
  }
  const retryAfterMs =
    error instanceof RiotBudgetExceededError
      ? error.retryAfterMs
      : error?.name === "RiotBudgetExceededError" &&
          Number.isInteger(
            (error as Error & { retryAfterMs?: unknown }).retryAfterMs,
          )
        ? ((error as Error & { retryAfterMs: number }).retryAfterMs ?? 0)
        : undefined;
  if (retryAfterMs !== undefined && retryAfterMs >= 0) {
    return Math.min(120_250, Math.max(1_000, retryAfterMs + 250));
  }
  return Math.min(60_000, 1_000 * 2 ** Math.max(0, attemptsMade - 1));
};

export type LocalRiotWorkerConfig =
  | { mode: "disabled" }
  | {
      mode: "local_development";
      databaseUrl: string;
      redisUrl: string;
      apiKey: string;
      rawStoragePath: string;
      matchCount: number;
      dataDragonVersion: string | null;
      keyring: ReturnType<typeof parseRestrictedIdentityKeyring>;
    };

function required(env: Environment, name: string) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is required in local Riot worker mode.`);
  return value;
}

function boundedMatchCount(value: string | undefined) {
  const count = value?.trim() ? Number(value) : 20;
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error("RIOT_LOCAL_MATCH_COUNT must be an integer from 1 to 100.");
  }
  return count;
}

function localRedis(value: string, environment: string | undefined) {
  const parsed = parseRedisUrl(value, environment);
  const url = new URL(parsed);
  if (
    url.protocol !== "redis:" ||
    !new Set(["127.0.0.1", "localhost", "::1"]).has(url.hostname) ||
    url.username ||
    url.password
  ) {
    throw new Error(
      "Local Riot worker requires loopback Redis without credentials.",
    );
  }
  return parsed;
}

export function readLocalRiotWorkerConfig(
  env: Environment = process.env,
  cwd = process.cwd(),
): LocalRiotWorkerConfig {
  const mode = env.RIOT_DATA_MODE?.trim() || "disabled";
  if (mode === "disabled") return { mode };
  if (mode !== "local_development") {
    throw new Error("RIOT_DATA_MODE must be disabled or local_development.");
  }
  if (env.NODE_ENV === "production") {
    throw new Error(
      "local_development Riot worker mode is forbidden in production.",
    );
  }
  const apiKey = required(env, "RIOT_API_KEY");
  if (apiKey.length > 256 || /\s/.test(apiKey)) {
    throw new Error("RIOT_API_KEY is invalid.");
  }
  const configuredPath =
    env.RIOT_RAW_STORAGE_PATH?.trim() || ".local-data/riot-raw";
  const rawStoragePath = isAbsolute(configuredPath)
    ? resolve(configuredPath)
    : resolve(cwd, configuredPath);
  return {
    mode,
    databaseUrl: parseDatabaseUrl(required(env, "DATABASE_URL")),
    redisUrl: localRedis(required(env, "REDIS_URL"), env.NODE_ENV),
    apiKey,
    rawStoragePath,
    matchCount: boundedMatchCount(env.RIOT_LOCAL_MATCH_COUNT),
    dataDragonVersion: env.RIOT_DATA_DRAGON_VERSION?.trim() || null,
    keyring: parseRestrictedIdentityKeyring({
      currentEncryptionVersion: env.RIOT_IDENTITY_CURRENT_KEY_VERSION,
      encryptionKey: env.RIOT_IDENTITY_ENCRYPTION_KEY,
      lookupKey: env.RIOT_IDENTITY_LOOKUP_KEY,
    }),
  };
}

function createLocalRawObjectStore(root: string) {
  return {
    async put(input: { key: string; body: Uint8Array }) {
      if (!/^riot-raw\/[A-Za-z0-9/_.-]{1,480}$/.test(input.key)) {
        throw new Error("Local raw Riot object key is invalid.");
      }
      const target = resolve(root, input.key);
      const escaped = relative(root, target);
      if (escaped.startsWith("..") || isAbsolute(escaped)) {
        throw new Error("Local raw Riot object escaped its storage root.");
      }
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, input.body, { flag: "w", mode: 0o600 });
    },
  };
}

interface LocalRiotDelivery {
  jobType: "player.resolve" | "player.refresh";
  idempotencyKey: string;
  methodVersion: typeof RIOT_INGESTION_VERSION;
  playerId?: string;
  platform?: PlayerRefreshIngestionInput["platform"];
  gameName?: string;
  tagLine?: string;
}

function parseDelivery(
  job: Pick<Job, "id" | "name" | "data">,
): LocalRiotDelivery {
  const data = job.data as Record<string, unknown>;
  if (
    (job.name !== "player.resolve" && job.name !== "player.refresh") ||
    typeof data.idempotencyKey !== "string" ||
    !/^[a-f0-9]{64}$/.test(data.idempotencyKey) ||
    data.methodVersion !== RIOT_INGESTION_VERSION ||
    job.id !== `ss-${data.idempotencyKey}`
  ) {
    throw new Error("Local Riot queue delivery is invalid.");
  }
  if (job.name === "player.resolve") {
    if (
      typeof data.platform !== "string" ||
      typeof data.gameName !== "string" ||
      typeof data.tagLine !== "string"
    ) {
      throw new Error("Local Riot resolution delivery is invalid.");
    }
    return {
      jobType: job.name,
      idempotencyKey: data.idempotencyKey,
      methodVersion: data.methodVersion,
      platform: data.platform as PlayerRefreshIngestionInput["platform"],
      gameName: data.gameName,
      tagLine: data.tagLine,
    };
  }
  if (
    typeof data.playerId !== "string" ||
    !/^ply_[A-Za-z0-9_-]{8,64}$/.test(data.playerId)
  ) {
    throw new Error("Local Riot refresh delivery is invalid.");
  }
  return {
    jobType: job.name,
    idempotencyKey: data.idempotencyKey,
    methodVersion: data.methodVersion,
    playerId: data.playerId,
  };
}

export type LocalRiotWorkerEvent =
  | { version: "local-riot-worker-event-v1"; type: "started" | "stopped" }
  | {
      version: "local-riot-worker-event-v1";
      type: "processor_failed";
      errorClass: string;
    };

export interface LocalRiotWorkerRuntimeDependencies {
  createDatabase?: (url: string) => DatabaseRuntime;
  createRedis?: (url: string) => ReturnType<typeof createRedisConnection>;
  createWorker?: (
    connection: ReturnType<typeof createRedisConnection>,
    processor: Processor,
  ) => Pick<Worker, "on" | "run" | "waitUntilReady" | "close">;
  ensureRawStorage?: (path: string) => Promise<void>;
  loadDataDragonVersions?: () => Promise<readonly string[]>;
  observer?: (event: LocalRiotWorkerEvent) => void | Promise<void>;
}

export function createLocalRiotWorkerRuntime(
  env: Environment = process.env,
  dependencies: LocalRiotWorkerRuntimeDependencies = {},
) {
  const config = readLocalRiotWorkerConfig(env);
  if (config.mode === "disabled") {
    return {
      config,
      start: async () => undefined,
      close: async () => undefined,
    };
  }
  const observer = dependencies.observer ?? (() => undefined);
  const emit = async (event: LocalRiotWorkerEvent) => {
    try {
      await observer(event);
    } catch {
      // Diagnostics cannot alter ingestion state.
    }
  };
  const database = (dependencies.createDatabase ?? createDatabaseRuntime)(
    config.databaseUrl,
  );
  const createRedis = dependencies.createRedis ?? createRedisConnection;
  const processorRedis = createRedis(config.redisUrl);
  const budgetRedis = createRedis(config.redisUrl);
  const budget = createRiotRateBudget({
    store: createRedisRiotBudgetStore(budgetRedis),
    applicationWindows: [
      { limit: 10, windowSeconds: 1 },
      { limit: 50, windowSeconds: 120 },
    ],
    methodWindows: {},
    namespace: "summonstats:riot-budget:local:v1",
  });
  const source = createRiotHttpClient({ apiKey: config.apiKey, budget });
  const identityProtector = createRestrictedIdentityProtector(config.keyring);
  const ingestionRepository = createRiotIngestionRepository(database.db);
  const aggregationRepository = createPublicAggregationRepository(database.db);
  const rawRepository = createRawRiotCaptureRepository(
    database.db,
    createLocalRawObjectStore(config.rawStoragePath),
  );
  const jobs = createJobExecutionRepository(database.db);
  const reads = createPublicRiotReadRepository(database.db);
  const processRefresh = createRiotPlayerRefreshProcessor({
    source,
    raw: rawRepository,
    repository: ingestionRepository,
    normalizer: createRiotNormalizationPort((puuid) =>
      identityProtector.lookup("puuid", puuid),
    ),
    identityProtector,
  });
  let dataDragonVersions: Promise<readonly string[]> | null = null;
  const loadDataDragonVersions =
    dependencies.loadDataDragonVersions ?? fetchOfficialDataDragonVersions;
  const getDataDragonVersions = () => {
    if (config.dataDragonVersion) return Promise.resolve([]);
    dataDragonVersions ??= loadDataDragonVersions();
    return dataDragonVersions;
  };
  const processor: Processor = async (job) => {
    const delivery = parseDelivery(job);
    const maxAttempts = job.opts.attempts ?? 1;
    return executeIdempotentJob(
      {
        queue: "interactive",
        jobType: delivery.jobType,
        idempotencyKey: delivery.idempotencyKey,
        methodVersion: delivery.methodVersion,
        attempt: job.attemptsMade + 1,
        maxAttempts,
      },
      jobs,
      async () => {
        const input =
          delivery.jobType === "player.resolve"
            ? {
                platform: delivery.platform!,
                gameName: delivery.gameName!,
                tagLine: delivery.tagLine!,
              }
            : await reads.getPlayerRiotId(delivery.playerId!);
        if (!input) throw new Error("Local Riot refresh player was not found.");
        const result = await processRefresh({
          ...input,
          matchCount: config.matchCount,
          dataDragonVersion: config.dataDragonVersion,
          dataDragonVersions: await getDataDragonVersions(),
        });
        await aggregationRepository.rebuild();
        await jobs.attachResource(delivery.idempotencyKey, result.playerRef);
        return result;
      },
    );
  };
  const worker = (
    dependencies.createWorker ??
    ((connection, workerProcessor) =>
      new Worker("interactive", workerProcessor, {
        connection,
        prefix: "summonstats",
        concurrency: 1,
        autorun: false,
        lockDuration: 5 * 60_000,
        settings: { backoffStrategy: riotAwareBackoffStrategy },
      }))
  )(processorRedis, processor);
  worker.on("failed", (_job, error) => {
    void emit({
      version: "local-riot-worker-event-v1",
      type: "processor_failed",
      errorClass: error.name,
    });
  });
  worker.on("error", (error) => {
    void emit({
      version: "local-riot-worker-event-v1",
      type: "processor_failed",
      errorClass: error.name,
    });
  });
  let started = false;
  let closed = false;
  let run: Promise<void> | null = null;
  return {
    config,
    async start() {
      if (started) return;
      if (closed) throw new Error("Local Riot worker runtime is closed.");
      await (
        dependencies.ensureRawStorage ??
        ((path) => mkdir(path, { recursive: true }))
      )(config.rawStoragePath);
      await budgetRedis.connect();
      run = worker.run();
      run.catch(() => undefined);
      await worker.waitUntilReady();
      started = true;
      await emit({ version: "local-riot-worker-event-v1", type: "started" });
    },
    async close() {
      if (closed) return;
      closed = true;
      await worker.close();
      processorRedis.disconnect(false);
      budgetRedis.disconnect(false);
      await database.close();
      if (run) await run.catch(() => undefined);
      if (started) {
        started = false;
        await emit({ version: "local-riot-worker-event-v1", type: "stopped" });
      }
    },
  };
}
