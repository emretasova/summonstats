import IORedis from "ioredis";

import type { AccountRateLimitStore } from "./account-rate-limit.js";

const localRedisHosts = new Set(["127.0.0.1", "::1", "localhost"]);
const accountBudgetKeyPattern =
  /^account:[a-f0-9]{64}:(?:global|[a-z]+(?:\.[a-z]+)*)$/;

const consumeFixedWindowScript = `
local current = tonumber(redis.call("GET", KEYS[1]) or "0")
local ttl = redis.call("TTL", KEYS[1])

if current == 0 or ttl < 0 then
  redis.call("SET", KEYS[1], 1, "EX", ARGV[1])
  return {1, 0}
end

if current >= tonumber(ARGV[2]) then
  return {0, ttl}
end

redis.call("INCR", KEYS[1])
return {1, 0}
`;

export interface AccountRateLimitRedisClient {
  readonly status?: string;
  connect(): Promise<unknown>;
  eval(
    script: string,
    numberOfKeys: number,
    ...args: string[]
  ): Promise<unknown>;
  quit(): Promise<unknown>;
  disconnect(reconnect?: boolean): void;
}

export function parseAccountRateLimitRedisUrl(
  value: string | undefined,
  environment = process.env.NODE_ENV ?? "development",
): string {
  const configured = value?.trim();
  if (!configured) {
    throw new Error("REDIS_URL is required in Redis account rate-limit mode.");
  }

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error("REDIS_URL must be an absolute Redis URL.");
  }

  if (url.protocol !== "redis:" && url.protocol !== "rediss:") {
    throw new Error("REDIS_URL must use redis:// or rediss://.");
  }
  if (!url.hostname || url.hash || url.search) {
    throw new Error(
      "REDIS_URL must include a host and no query or fragment state.",
    );
  }
  if (
    url.pathname !== "" &&
    url.pathname !== "/" &&
    !/^\/\d+$/.test(url.pathname)
  ) {
    throw new Error(
      "REDIS_URL path may contain only a numeric database index.",
    );
  }
  if (
    environment === "production" &&
    url.protocol !== "rediss:" &&
    !localRedisHosts.has(url.hostname)
  ) {
    throw new Error("Production Redis connections must use TLS (rediss://).");
  }

  return configured;
}

export function createAccountRateLimitRedisClient(
  redisUrl: string,
): AccountRateLimitRedisClient {
  return new IORedis(parseAccountRateLimitRedisUrl(redisUrl), {
    commandTimeout: 2_000,
    connectTimeout: 5_000,
    enableReadyCheck: true,
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy(times) {
      return times > 3 ? null : Math.min(times * 100, 1_000);
    },
  });
}

function parseRedisResult(result: unknown) {
  if (!Array.isArray(result) || result.length !== 2) {
    throw new Error("Redis account budget returned an invalid result.");
  }
  const allowed = Number(result[0]);
  const retryAfterSeconds = Number(result[1]);
  if (
    (allowed !== 0 && allowed !== 1) ||
    !Number.isInteger(retryAfterSeconds) ||
    retryAfterSeconds < 0 ||
    retryAfterSeconds > 86_400
  ) {
    throw new Error("Redis account budget returned invalid evidence.");
  }
  return { allowed: allowed === 1, retryAfterSeconds };
}

export function createRedisAccountRateLimitStore(
  client: AccountRateLimitRedisClient,
): AccountRateLimitStore {
  return {
    async consume(input) {
      if (!accountBudgetKeyPattern.test(input.key)) {
        throw new Error("Account budget key is invalid.");
      }
      if (
        !Number.isInteger(input.limit) ||
        input.limit < 1 ||
        input.limit > 10_000
      ) {
        throw new Error("Account budget limit is invalid.");
      }
      if (
        !Number.isInteger(input.windowSeconds) ||
        input.windowSeconds < 1 ||
        input.windowSeconds > 86_400
      ) {
        throw new Error("Account budget window is invalid.");
      }

      const result = await client.eval(
        consumeFixedWindowScript,
        1,
        `summonstats:account-budget:v1:${input.key}`,
        String(input.windowSeconds),
        String(input.limit),
      );
      return parseRedisResult(result);
    },
  };
}

export async function closeAccountRateLimitRedisClient(
  client: AccountRateLimitRedisClient,
) {
  if (client.status === "wait" || client.status === "end") {
    client.disconnect(false);
    return;
  }
  try {
    await client.quit();
  } catch {
    client.disconnect(false);
  }
}
