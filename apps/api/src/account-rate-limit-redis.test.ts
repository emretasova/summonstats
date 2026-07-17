import { describe, expect, it, vi } from "vitest";

import {
  closeAccountRateLimitRedisClient,
  createRedisAccountRateLimitStore,
  parseAccountRateLimitRedisUrl,
  type AccountRateLimitRedisClient,
} from "./account-rate-limit-redis.js";

function redisClient(
  overrides: Partial<AccountRateLimitRedisClient> = {},
): AccountRateLimitRedisClient {
  return {
    status: "ready",
    connect: vi.fn(async () => undefined),
    eval: vi.fn(async () => [1, 0]),
    quit: vi.fn(async () => "OK"),
    disconnect: vi.fn(),
    ...overrides,
  };
}

describe("Redis account mutation budgets", () => {
  it("validates Redis transport and production TLS", () => {
    expect(
      parseAccountRateLimitRedisUrl(
        "rediss://cache.example.com:6380/2",
        "production",
      ),
    ).toBe("rediss://cache.example.com:6380/2");
    expect(
      parseAccountRateLimitRedisUrl("redis://localhost:6379/0", "production"),
    ).toBe("redis://localhost:6379/0");
    expect(() =>
      parseAccountRateLimitRedisUrl(
        "redis://cache.example.com:6379/0",
        "production",
      ),
    ).toThrow(/TLS/);
    expect(() =>
      parseAccountRateLimitRedisUrl("https://cache.example.com", "test"),
    ).toThrow(/redis:\/\//);
    expect(() =>
      parseAccountRateLimitRedisUrl("redis://localhost/not-a-db", "test"),
    ).toThrow(/database index/);
  });

  it("executes one atomic fixed-window script with a bounded namespaced key", async () => {
    const evalCommand = vi.fn(async () => [0, 37]);
    const client = redisClient({ eval: evalCommand });
    const store = createRedisAccountRateLimitStore(client);

    await expect(
      store.consume({
        key: `account:${"a".repeat(64)}:privacy.request`,
        limit: 3,
        windowSeconds: 3_600,
      }),
    ).resolves.toEqual({ allowed: false, retryAfterSeconds: 37 });
    expect(evalCommand).toHaveBeenCalledOnce();
    const [, key, window, limit] = evalCommand.mock.calls[0]!.slice(1);
    expect(key).toBe(
      `summonstats:account-budget:v1:account:${"a".repeat(64)}:privacy.request`,
    );
    expect(window).toBe("3600");
    expect(limit).toBe("3");
  });

  it("rejects malformed keys, policies, and Redis evidence", async () => {
    const store = createRedisAccountRateLimitStore(redisClient());
    await expect(
      store.consume({
        key: "account:raw-user:global",
        limit: 60,
        windowSeconds: 60,
      }),
    ).rejects.toThrow(/key/);
    await expect(
      store.consume({
        key: `account:${"a".repeat(64)}:global`,
        limit: 0,
        windowSeconds: 60,
      }),
    ).rejects.toThrow(/limit/);

    const malformed = createRedisAccountRateLimitStore(
      redisClient({ eval: vi.fn(async () => [2, -1]) }),
    );
    await expect(
      malformed.consume({
        key: `account:${"a".repeat(64)}:global`,
        limit: 60,
        windowSeconds: 60,
      }),
    ).rejects.toThrow(/evidence/);
  });

  it("closes ready clients and disconnects clients that never connected", async () => {
    const ready = redisClient();
    await closeAccountRateLimitRedisClient(ready);
    expect(ready.quit).toHaveBeenCalledOnce();

    const waiting = redisClient({ status: "wait" });
    await closeAccountRateLimitRedisClient(waiting);
    expect(waiting.quit).not.toHaveBeenCalled();
    expect(waiting.disconnect).toHaveBeenCalledWith(false);
  });
});
