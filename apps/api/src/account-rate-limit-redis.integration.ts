import { randomBytes } from "node:crypto";

import { afterEach, describe, expect, it } from "vitest";

import {
  closeAccountRateLimitRedisClient,
  createAccountRateLimitRedisClient,
  createRedisAccountRateLimitStore,
  type AccountRateLimitRedisClient,
} from "./account-rate-limit-redis.js";

function requiredTestRedisUrl() {
  const value = process.env.TEST_REDIS_URL?.trim();
  if (!value) {
    throw new Error(
      "TEST_REDIS_URL is required for the opt-in real Redis integration suite.",
    );
  }
  return value;
}

const testRedisUrl = requiredTestRedisUrl();
const clients = new Set<AccountRateLimitRedisClient>();

async function connectedClient() {
  const client = createAccountRateLimitRedisClient(testRedisUrl);
  clients.add(client);
  await client.connect();
  return client;
}

function uniqueBudgetKey(operation = "global") {
  return `account:${randomBytes(32).toString("hex")}:${operation}`;
}

afterEach(async () => {
  await Promise.all(
    [...clients].map((client) => closeAccountRateLimitRedisClient(client)),
  );
  clients.clear();
});

describe("real Redis account mutation budgets", () => {
  it("admits exactly the configured count under concurrent consumption", async () => {
    const store = createRedisAccountRateLimitStore(await connectedClient());
    const uniqueKey = uniqueBudgetKey();
    const results = await Promise.all(
      Array.from({ length: 50 }, () =>
        store.consume({
          key: uniqueKey,
          limit: 10,
          windowSeconds: 5,
        }),
      ),
    );

    expect(results.filter((result) => result.allowed)).toHaveLength(10);
    const denied = results.filter((result) => !result.allowed);
    expect(denied).toHaveLength(40);
    expect(
      denied.every(
        (result) =>
          result.retryAfterSeconds >= 0 && result.retryAfterSeconds <= 5,
      ),
    ).toBe(true);
  });

  it("opens a new fixed window after expiry", async () => {
    const store = createRedisAccountRateLimitStore(await connectedClient());
    const key = uniqueBudgetKey();

    await expect(
      store.consume({ key, limit: 1, windowSeconds: 1 }),
    ).resolves.toEqual({ allowed: true, retryAfterSeconds: 0 });
    await expect(
      store.consume({ key, limit: 1, windowSeconds: 1 }),
    ).resolves.toMatchObject({ allowed: false });
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    await expect(
      store.consume({ key, limit: 1, windowSeconds: 1 }),
    ).resolves.toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it("preserves state across client replacement and rejects closed-client use", async () => {
    const key = uniqueBudgetKey();
    const firstClient = await connectedClient();
    const firstStore = createRedisAccountRateLimitStore(firstClient);
    await expect(
      firstStore.consume({ key, limit: 2, windowSeconds: 5 }),
    ).resolves.toMatchObject({ allowed: true });
    await closeAccountRateLimitRedisClient(firstClient);
    clients.delete(firstClient);

    const replacementClient = await connectedClient();
    const replacementStore =
      createRedisAccountRateLimitStore(replacementClient);
    await expect(
      replacementStore.consume({ key, limit: 2, windowSeconds: 5 }),
    ).resolves.toMatchObject({ allowed: true });
    await expect(
      replacementStore.consume({ key, limit: 2, windowSeconds: 5 }),
    ).resolves.toMatchObject({ allowed: false });

    await closeAccountRateLimitRedisClient(replacementClient);
    clients.delete(replacementClient);
    await expect(
      replacementStore.consume({ key, limit: 2, windowSeconds: 5 }),
    ).rejects.toThrow();
  });
});
