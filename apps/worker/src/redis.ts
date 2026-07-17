import IORedis from "ioredis";

const localRedisHosts = new Set(["127.0.0.1", "::1", "localhost"]);

export function parseRedisUrl(
  value: string | undefined,
  environment = process.env.NODE_ENV ?? "development",
): string {
  if (!value) {
    throw new Error("REDIS_URL is required for worker runtimes.");
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("REDIS_URL must be an absolute Redis URL.");
  }

  if (url.protocol !== "redis:" && url.protocol !== "rediss:") {
    throw new Error("REDIS_URL must use redis:// or rediss://.");
  }

  if (!url.hostname || url.hash || url.search) {
    throw new Error(
      "REDIS_URL must include a host and must not include query or fragment state.",
    );
  }

  if (
    url.pathname !== "" &&
    url.pathname !== "/" &&
    !/^\/\d+$/.test(url.pathname)
  ) {
    throw new Error(
      "REDIS_URL path may contain only a numeric Redis database index.",
    );
  }

  if (
    environment === "production" &&
    url.protocol !== "rediss:" &&
    !localRedisHosts.has(url.hostname)
  ) {
    throw new Error("Production Redis connections must use TLS (rediss://).");
  }

  return value;
}

export function createRedisConnection(redisUrl: string): IORedis {
  return new IORedis(parseRedisUrl(redisUrl), {
    enableReadyCheck: true,
    lazyConnect: true,
    maxRetriesPerRequest: null,
  });
}
