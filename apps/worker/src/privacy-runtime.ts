import { Worker, type Job } from "bullmq";
import {
  createAccountPrivacyDataRepository,
  createAccountPrivacyDispatchRepository,
  createAccountPrivacyJobRepository,
  createDatabaseRuntime,
  parseDatabaseUrl,
  type DatabaseRuntime,
} from "@summonstats/database";
import {
  createSupabasePrivateObjectStore,
  parseAccountExportKeyring,
  parseSupabasePrivateObjectStoreConfig,
} from "@summonstats/privacy";

import {
  cleanupExpiredAccountExports,
  createAccountPrivacyPurgeAdapter,
  createEncryptedAccountExportArtifactBuilder,
} from "./account-export.js";
import { executeAccountPrivacyWorkflow } from "./account-privacy.js";
import { createDurableAccountPrivacyWorkflowStore } from "./account-privacy-durable.js";
import { dispatchAccountPrivacyBatch } from "./account-privacy-dispatcher.js";
import { createQueueRegistry } from "./queue-registry.js";
import { createRedisConnection, parseRedisUrl } from "./redis.js";

type Environment = Record<string, string | undefined>;

export interface PrivacyWorkerLiveConfig {
  mode: "live";
  databaseUrl: string;
  redisUrl: string;
  storage: ReturnType<typeof parseSupabasePrivateObjectStoreConfig>;
  keyring: ReturnType<typeof parseAccountExportKeyring>;
  dispatchIntervalMs: number;
  cleanupIntervalMs: number;
  concurrency: number;
}

export type PrivacyWorkerConfig =
  { mode: "disabled" } | PrivacyWorkerLiveConfig;

export type PrivacyWorkerEvent =
  | { version: "privacy-worker-event-v1"; type: "started" | "stopped" }
  | {
      version: "privacy-worker-event-v1";
      type: "dispatch_failed" | "cleanup_failed" | "processor_failed";
      errorClass: string;
    };

export type PrivacyWorkerEventObserver = (
  event: PrivacyWorkerEvent,
) => void | Promise<void>;

function required(env: Environment, name: string) {
  const value = env[name]?.trim();
  if (!value)
    throw new Error(`${name} is required in live privacy worker mode.`);
  return value;
}

function boundedInteger(
  value: string | undefined,
  fallback: number,
  name: string,
  minimum: number,
  maximum: number,
) {
  const parsed =
    value === undefined || value.trim() === "" ? fallback : Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new Error(
      `${name} must be an integer from ${minimum} to ${maximum}.`,
    );
  }
  return parsed;
}

export function readPrivacyWorkerConfig(
  env: Environment = process.env,
): PrivacyWorkerConfig {
  const mode = env.PRIVACY_WORKER_MODE?.trim() || "disabled";
  if (mode === "disabled") return { mode: "disabled" };
  if (mode !== "live") {
    throw new Error("PRIVACY_WORKER_MODE must be disabled or live.");
  }
  if ((env.ACCOUNT_EXPORT_STORAGE_MODE?.trim() || "disabled") !== "supabase") {
    throw new Error(
      "Live privacy workers require ACCOUNT_EXPORT_STORAGE_MODE=supabase.",
    );
  }
  return {
    mode: "live",
    databaseUrl: parseDatabaseUrl(required(env, "DATABASE_URL")),
    redisUrl: parseRedisUrl(required(env, "REDIS_URL"), env.NODE_ENV),
    storage: parseSupabasePrivateObjectStoreConfig(
      {
        baseUrl: required(env, "ACCOUNT_EXPORT_STORAGE_URL"),
        bucket: required(env, "ACCOUNT_EXPORT_STORAGE_BUCKET"),
        serviceRoleKey: required(env, "ACCOUNT_EXPORT_STORAGE_SERVICE_KEY"),
      },
      env.NODE_ENV,
    ),
    keyring: parseAccountExportKeyring(
      required(env, "ACCOUNT_EXPORT_KEYRING"),
      required(env, "ACCOUNT_EXPORT_CURRENT_KEY_VERSION"),
    ),
    dispatchIntervalMs: boundedInteger(
      env.PRIVACY_DISPATCH_INTERVAL_MS,
      1_000,
      "PRIVACY_DISPATCH_INTERVAL_MS",
      100,
      60_000,
    ),
    cleanupIntervalMs: boundedInteger(
      env.PRIVACY_EXPORT_CLEANUP_INTERVAL_MS,
      60_000,
      "PRIVACY_EXPORT_CLEANUP_INTERVAL_MS",
      10_000,
      86_400_000,
    ),
    concurrency: boundedInteger(
      env.PRIVACY_WORKER_CONCURRENCY,
      4,
      "PRIVACY_WORKER_CONCURRENCY",
      1,
      32,
    ),
  };
}

export interface PrivacyDelivery {
  requestId: string;
  idempotencyKey: string;
  methodVersion: "account-privacy-v1";
}

export function parsePrivacyDelivery(
  job: Pick<Job, "id" | "name" | "data">,
): PrivacyDelivery {
  const data = job.data as Record<string, unknown>;
  if (
    (job.name !== "account.export" && job.name !== "account.delete") ||
    typeof data.requestId !== "string" ||
    !/^prq_[A-Za-z0-9_-]{8,64}$/.test(data.requestId) ||
    typeof data.idempotencyKey !== "string" ||
    !/^[a-f0-9]{64}$/.test(data.idempotencyKey) ||
    data.methodVersion !== "account-privacy-v1" ||
    job.id !== `ss-${data.idempotencyKey}`
  ) {
    throw new Error("Account privacy queue delivery is invalid.");
  }
  return {
    requestId: data.requestId,
    idempotencyKey: data.idempotencyKey,
    methodVersion: data.methodVersion,
  };
}

export interface PrivacyWorkerRuntime {
  config: PrivacyWorkerConfig;
  start(): Promise<void>;
  close(): Promise<void>;
}

export interface PrivacyWorkerRuntimeDependencies {
  createDatabase?: (url: string) => DatabaseRuntime;
  observer?: PrivacyWorkerEventObserver;
}

function errorClass(error: unknown) {
  return error instanceof Error ? error.name : typeof error;
}

export function createPrivacyWorkerRuntime(
  env: Environment = process.env,
  dependencies: PrivacyWorkerRuntimeDependencies = {},
): PrivacyWorkerRuntime {
  const config = readPrivacyWorkerConfig(env);
  if (config.mode === "disabled") {
    return {
      config,
      start: async () => undefined,
      close: async () => undefined,
    };
  }
  const observer = dependencies.observer ?? (() => undefined);
  const emit = async (event: PrivacyWorkerEvent) => {
    try {
      await observer(event);
    } catch {
      // Diagnostics must not alter privacy authorization or durable state.
    }
  };
  const database = (dependencies.createDatabase ?? createDatabaseRuntime)(
    config.databaseUrl,
  );
  const publisherRedis = createRedisConnection(config.redisUrl);
  const processorRedis = createRedisConnection(config.redisUrl);
  const queues = createQueueRegistry(publisherRedis);
  const dispatchRepository = createAccountPrivacyDispatchRepository(
    database.db,
  );
  const jobRepository = createAccountPrivacyJobRepository(database.db);
  const dataRepository = createAccountPrivacyDataRepository(database.db);
  const objectStore = createSupabasePrivateObjectStore(config.storage);
  const workflowStore = createDurableAccountPrivacyWorkflowStore(
    jobRepository,
    {
      artifactBuilder: createEncryptedAccountExportArtifactBuilder(
        dataRepository,
        objectStore,
        config.keyring,
      ),
      purgeAdapter: createAccountPrivacyPurgeAdapter(
        dataRepository,
        objectStore,
      ),
      leaseSeconds: 300,
    },
  );

  const worker = new Worker(
    "maintenance",
    async (job) => {
      const delivery = parsePrivacyDelivery(job);
      const result = await executeAccountPrivacyWorkflow(
        delivery.requestId,
        workflowStore,
        new Date(),
        delivery.idempotencyKey,
      );
      if (result.state === "busy") {
        throw new Error(
          "Account privacy delivery is waiting for its durable lease.",
        );
      }
      return result;
    },
    {
      connection: processorRedis,
      prefix: "summonstats",
      concurrency: config.concurrency,
      autorun: false,
    },
  );
  worker.on("failed", () => {
    void emit({
      version: "privacy-worker-event-v1",
      type: "processor_failed",
      errorClass: "AccountPrivacyProcessorFailure",
    });
  });
  worker.on("error", (error) => {
    void emit({
      version: "privacy-worker-event-v1",
      type: "processor_failed",
      errorClass: errorClass(error),
    });
  });

  let dispatchTimer: NodeJS.Timeout | null = null;
  let cleanupTimer: NodeJS.Timeout | null = null;
  let dispatchRunning = false;
  let cleanupRunning = false;
  let started = false;
  let processorRun: Promise<void> | null = null;

  const dispatch = async () => {
    if (dispatchRunning) return;
    dispatchRunning = true;
    try {
      await dispatchAccountPrivacyBatch(dispatchRepository, queues);
    } catch (error) {
      await emit({
        version: "privacy-worker-event-v1",
        type: "dispatch_failed",
        errorClass: errorClass(error),
      });
    } finally {
      dispatchRunning = false;
    }
  };
  const cleanup = async () => {
    if (cleanupRunning) return;
    cleanupRunning = true;
    try {
      await cleanupExpiredAccountExports(dataRepository, objectStore);
    } catch (error) {
      await emit({
        version: "privacy-worker-event-v1",
        type: "cleanup_failed",
        errorClass: errorClass(error),
      });
    } finally {
      cleanupRunning = false;
    }
  };

  return {
    config,
    async start() {
      if (started) return;
      try {
        await Promise.all([publisherRedis.connect(), processorRedis.connect()]);
        processorRun = worker.run();
        processorRun.catch(() => undefined);
        await dispatch();
        await cleanup();
        dispatchTimer = setInterval(
          () => void dispatch(),
          config.dispatchIntervalMs,
        );
        cleanupTimer = setInterval(
          () => void cleanup(),
          config.cleanupIntervalMs,
        );
        dispatchTimer.unref();
        cleanupTimer.unref();
        started = true;
        await emit({ version: "privacy-worker-event-v1", type: "started" });
      } catch (error) {
        await this.close();
        throw error;
      }
    },
    async close() {
      if (dispatchTimer) clearInterval(dispatchTimer);
      if (cleanupTimer) clearInterval(cleanupTimer);
      dispatchTimer = null;
      cleanupTimer = null;
      await worker.close();
      await queues.close();
      publisherRedis.disconnect(false);
      processorRedis.disconnect(false);
      await database.close();
      if (processorRun) await processorRun.catch(() => undefined);
      processorRun = null;
      if (started) {
        started = false;
        await emit({ version: "privacy-worker-event-v1", type: "stopped" });
      }
    },
  };
}
