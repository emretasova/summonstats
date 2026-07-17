import {
  createAccountPrivacyDataRepository,
  createAccountPrivacyDeadLetterRepository,
  createAccountRepository,
  createAiExplanationRepository,
  createDatabaseRuntime,
  createPersonalAnalysisRepository,
  parseDatabaseUrl,
} from "@summonstats/database";
import {
  createSupabasePrivateObjectStore,
  parseAccountExportKeyring,
  parseSupabasePrivateObjectStoreConfig,
} from "@summonstats/privacy";

import type { BuildAppOptions } from "./app.js";
import { createAccountExportDownloadService } from "./account-export.js";
import {
  createDatabaseAccountService,
  createDatabaseAccountPrivacyOperationsService,
  createDatabaseAccountSessionResolver,
  createDatabasePersonalAnalysisService,
  createSameOriginAccountMutationGuard,
} from "./account-service.js";
import {
  closeAccountRateLimitRedisClient,
  createAccountRateLimitRedisClient,
  createRedisAccountRateLimitStore,
  parseAccountRateLimitRedisUrl,
  type AccountRateLimitRedisClient,
} from "./account-rate-limit-redis.js";
import { createStoredAccountMutationRateLimiter } from "./account-rate-limit.js";

type Environment = Record<string, string | undefined>;

export type AccountRuntimeConfig =
  | { mode: "disabled" }
  | {
      mode: "database";
      databaseUrl: string;
      webOrigin: string;
      rateLimit: { mode: "disabled" } | { mode: "redis"; redisUrl: string };
      exportDownload:
        | { mode: "disabled" }
        | {
            mode: "supabase";
            storage: ReturnType<typeof parseSupabasePrivateObjectStoreConfig>;
            keyring: ReturnType<typeof parseAccountExportKeyring>;
          };
    };

function required(env: Environment, name: string) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is required in database account mode.`);
  return value;
}

function parseWebOrigin(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("PUBLIC_WEB_ORIGIN must be an absolute URL.");
  }
  const local = new Set(["127.0.0.1", "::1", "localhost"]).has(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("PUBLIC_WEB_ORIGIN must use HTTPS outside localhost.");
  }
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("PUBLIC_WEB_ORIGIN must be a clean origin.");
  }
  return url.origin;
}

export function readAccountRuntimeConfig(
  env: Environment = process.env,
): AccountRuntimeConfig {
  const mode = env.ACCOUNT_DATA_MODE?.trim() || "disabled";
  const rateLimitMode = env.ACCOUNT_RATE_LIMIT_MODE?.trim() || "disabled";
  const exportMode = env.ACCOUNT_EXPORT_STORAGE_MODE?.trim() || "disabled";
  if (rateLimitMode !== "disabled" && rateLimitMode !== "redis") {
    throw new Error("ACCOUNT_RATE_LIMIT_MODE must be disabled or redis.");
  }
  if (mode === "disabled") {
    if (rateLimitMode !== "disabled") {
      throw new Error(
        "Redis account rate limiting requires ACCOUNT_DATA_MODE=database.",
      );
    }
    if (exportMode !== "disabled") {
      throw new Error(
        "Account export storage requires ACCOUNT_DATA_MODE=database.",
      );
    }
    return { mode: "disabled" };
  }
  if (mode !== "database") {
    throw new Error("ACCOUNT_DATA_MODE must be disabled or database.");
  }
  if (exportMode !== "disabled" && exportMode !== "supabase") {
    throw new Error(
      "ACCOUNT_EXPORT_STORAGE_MODE must be disabled or supabase.",
    );
  }
  return {
    mode: "database",
    databaseUrl: parseDatabaseUrl(required(env, "DATABASE_URL")),
    webOrigin: parseWebOrigin(required(env, "PUBLIC_WEB_ORIGIN")),
    rateLimit:
      rateLimitMode === "redis"
        ? {
            mode: "redis",
            redisUrl: parseAccountRateLimitRedisUrl(
              required(env, "REDIS_URL"),
              env.NODE_ENV,
            ),
          }
        : { mode: "disabled" },
    exportDownload:
      exportMode === "supabase"
        ? {
            mode: "supabase",
            storage: parseSupabasePrivateObjectStoreConfig(
              {
                baseUrl: required(env, "ACCOUNT_EXPORT_STORAGE_URL"),
                bucket: required(env, "ACCOUNT_EXPORT_STORAGE_BUCKET"),
                serviceRoleKey: required(
                  env,
                  "ACCOUNT_EXPORT_STORAGE_SERVICE_KEY",
                ),
              },
              env.NODE_ENV,
            ),
            keyring: parseAccountExportKeyring(
              required(env, "ACCOUNT_EXPORT_KEYRING"),
              required(env, "ACCOUNT_EXPORT_CURRENT_KEY_VERSION"),
            ),
          }
        : { mode: "disabled" },
  };
}

export interface AccountRuntimeDependencies {
  createRedisClient?: (redisUrl: string) => AccountRateLimitRedisClient;
}

export function createAccountApiRuntime(
  env: Environment = process.env,
  dependencies: AccountRuntimeDependencies = {},
): {
  options: BuildAppOptions;
  start: () => Promise<void>;
  close: () => Promise<void>;
} {
  const config = readAccountRuntimeConfig(env);
  if (config.mode === "disabled") {
    return {
      options: {},
      start: async () => undefined,
      close: async () => undefined,
    };
  }

  const database = createDatabaseRuntime(config.databaseUrl);
  const repository = createAccountRepository(database.db);
  const privacyDataRepository = createAccountPrivacyDataRepository(database.db);
  const privacyDeadLetterRepository = createAccountPrivacyDeadLetterRepository(
    database.db,
  );
  const personalAnalysisRepository = createPersonalAnalysisRepository(
    database.db,
  );
  const aiExplanationRepository = createAiExplanationRepository(database.db);
  const redisClient =
    config.rateLimit.mode === "redis"
      ? (dependencies.createRedisClient ?? createAccountRateLimitRedisClient)(
          config.rateLimit.redisUrl,
        )
      : null;
  return {
    options: {
      accountService: createDatabaseAccountService(repository),
      accountSessionResolver: createDatabaseAccountSessionResolver(repository),
      accountMutationGuard: createSameOriginAccountMutationGuard(
        config.webOrigin,
      ),
      accountMutationRateLimiter: redisClient
        ? createStoredAccountMutationRateLimiter(
            createRedisAccountRateLimitStore(redisClient),
          )
        : undefined,
      accountExportDownloadService:
        config.exportDownload.mode === "supabase"
          ? createAccountExportDownloadService(
              privacyDataRepository,
              createSupabasePrivateObjectStore(config.exportDownload.storage),
              config.exportDownload.keyring,
            )
          : undefined,
      accountPrivacyOperationsService:
        createDatabaseAccountPrivacyOperationsService(
          privacyDeadLetterRepository,
        ),
      personalAnalysisService: createDatabasePersonalAnalysisService(
        personalAnalysisRepository,
        aiExplanationRepository,
      ),
    },
    async start() {
      if (!redisClient) return;
      try {
        await redisClient.connect();
      } catch (error) {
        redisClient.disconnect(false);
        throw error;
      }
    },
    async close() {
      await Promise.all([
        database.close(),
        redisClient
          ? closeAccountRateLimitRedisClient(redisClient)
          : Promise.resolve(),
      ]);
    },
  };
}
