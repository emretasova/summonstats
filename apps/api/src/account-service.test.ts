import type { AccountRepository } from "@summonstats/database";
import { describe, expect, it, vi } from "vitest";

import { AccountMutationForbiddenError } from "./account-boundaries.js";
import type { AccountRateLimitRedisClient } from "./account-rate-limit-redis.js";
import {
  createAccountApiRuntime,
  readAccountRuntimeConfig,
} from "./account-runtime.js";
import {
  createDatabaseAccountService,
  createDatabaseAccountSessionResolver,
  createSameOriginAccountMutationGuard,
  parseAuthSessionCookie,
} from "./account-service.js";

function repositoryStub(
  overrides: Partial<AccountRepository> = {},
): AccountRepository {
  return {
    resolveActiveSession: vi.fn(async () => null),
    revokeCurrentSession: vi.fn(async () => undefined),
    getSelf: vi.fn(async () => {
      throw new Error("not implemented");
    }),
    updatePreferences: vi.fn(async () => {
      throw new Error("not implemented");
    }),
    requestPrivacyOperation: vi.fn(async () => {
      throw new Error("not implemented");
    }),
    listSavedPlayers: vi.fn(async () => []),
    savePlayer: vi.fn(async () => {
      throw new Error("not implemented");
    }),
    removeSavedPlayer: vi.fn(async () => undefined),
    listSavedMatchups: vi.fn(async () => []),
    saveMatchup: vi.fn(async () => {
      throw new Error("not implemented");
    }),
    removeSavedMatchup: vi.fn(async () => undefined),
    listDevices: vi.fn(async () => []),
    revokeDevice: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe("M4 account security boundaries", () => {
  it("parses one allowlisted Auth.js database-session cookie", () => {
    expect(
      parseAuthSessionCookie(
        "theme=dark; authjs.session-token=valid-session-token-1234",
      ),
    ).toBe("valid-session-token-1234");
    expect(
      parseAuthSessionCookie(
        "__Secure-authjs.session-token=secure-session-token-1234",
      ),
    ).toBe("secure-session-token-1234");
    expect(
      parseAuthSessionCookie(
        "authjs.session-token=first-session-token; __Secure-authjs.session-token=second-session-token",
      ),
    ).toBeNull();
    expect(
      parseAuthSessionCookie("authjs.session-token=bad%ZZtoken"),
    ).toBeNull();
  });

  it("rejects bearer ambiguity and resolves only active cookie sessions", async () => {
    const repository = repositoryStub({
      resolveActiveSession: vi.fn(async (token) =>
        token === "valid-session-token-1234" ? "internal-user-id" : null,
      ),
    });
    const resolver = createDatabaseAccountSessionResolver(repository);

    await expect(
      resolver.resolve({
        authorization: "Bearer unsupported",
        cookie: "authjs.session-token=valid-session-token-1234",
      }),
    ).resolves.toBeNull();
    await expect(
      resolver.resolve({
        cookie: "authjs.session-token=valid-session-token-1234",
      }),
    ).resolves.toEqual({
      userId: "internal-user-id",
      sessionToken: "valid-session-token-1234",
    });
  });

  it("requires an exact configured origin for cookie-authenticated mutations", () => {
    const guard = createSameOriginAccountMutationGuard(
      "https://app.example.com",
    );
    expect(() =>
      guard.assertAllowed({ origin: "https://app.example.com" }),
    ).not.toThrow();
    expect(() =>
      guard.assertAllowed({ origin: "https://attacker.example" }),
    ).toThrow(AccountMutationForbiddenError);
    expect(() => guard.assertAllowed({})).toThrow(
      AccountMutationForbiddenError,
    );
  });

  it("hashes privacy idempotency scope before repository persistence", async () => {
    const requestPrivacyOperation = vi.fn(async (input) => ({
      requestId: "prq_01JZ8WQ4H8N5V2K3",
      requestType: input.requestType,
      state: "requested" as const,
      requestedAt: "2026-07-15T00:00:00.000Z",
    }));
    const service = createDatabaseAccountService(
      repositoryStub({ requestPrivacyOperation }),
    );

    await service.requestPrivacyOperation(
      "internal-user-id",
      { requestType: "export" },
      "browser-generated-key",
    );
    expect(requestPrivacyOperation).toHaveBeenCalledOnce();
    const [input] = requestPrivacyOperation.mock.calls[0]!;
    expect(input.idempotencyKeyHash).toMatch(/^[a-f0-9]{64}$/);
    expect(input.idempotencyKeyHash).not.toContain("browser-generated-key");
  });

  it("revokes only the authenticated session and user-scoped device", async () => {
    const revokeCurrentSession = vi.fn(async () => undefined);
    const revokeDevice = vi.fn(async () => undefined);
    const listDevices = vi.fn(async () => []);
    const service = createDatabaseAccountService(
      repositoryStub({ revokeCurrentSession, revokeDevice, listDevices }),
    );

    await service.logout("internal-user-id", "current-session-token");
    await service.listDevices("internal-user-id");
    await service.revokeDevice("internal-user-id", "dev_01JZ8WQ4H8N5V2K3");

    expect(revokeCurrentSession).toHaveBeenCalledWith(
      "internal-user-id",
      "current-session-token",
    );
    expect(listDevices).toHaveBeenCalledWith("internal-user-id");
    expect(revokeDevice).toHaveBeenCalledWith(
      "internal-user-id",
      "dev_01JZ8WQ4H8N5V2K3",
    );
  });
});

describe("M4 account runtime configuration", () => {
  it("defaults to disabled and validates the explicit database mode", () => {
    expect(readAccountRuntimeConfig({})).toEqual({ mode: "disabled" });
    expect(
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "database",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://localhost:3000",
      }),
    ).toEqual({
      mode: "database",
      databaseUrl: "postgresql://localhost:5432/summonstats",
      webOrigin: "http://localhost:3000",
      rateLimit: { mode: "disabled" },
      exportDownload: { mode: "disabled" },
    });
    expect(
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "database",
        ACCOUNT_RATE_LIMIT_MODE: "redis",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://localhost:3000",
        REDIS_URL: "redis://localhost:6379/0",
        NODE_ENV: "test",
      }),
    ).toEqual({
      mode: "database",
      databaseUrl: "postgresql://localhost:5432/summonstats",
      webOrigin: "http://localhost:3000",
      rateLimit: {
        mode: "redis",
        redisUrl: "redis://localhost:6379/0",
      },
      exportDownload: { mode: "disabled" },
    });
    const keyring = JSON.stringify({
      1: Buffer.alloc(32, 1).toString("base64"),
    });
    expect(
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "database",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://localhost:3000",
        ACCOUNT_EXPORT_STORAGE_MODE: "supabase",
        ACCOUNT_EXPORT_STORAGE_URL: "http://localhost:54321",
        ACCOUNT_EXPORT_STORAGE_BUCKET: "account-exports",
        ACCOUNT_EXPORT_STORAGE_SERVICE_KEY: "fixture-service-role-key-value",
        ACCOUNT_EXPORT_KEYRING: keyring,
        ACCOUNT_EXPORT_CURRENT_KEY_VERSION: "1",
        NODE_ENV: "test",
      }),
    ).toMatchObject({
      mode: "database",
      exportDownload: {
        mode: "supabase",
        storage: { bucket: "account-exports" },
        keyring: { currentVersion: 1 },
      },
    });
  });

  it("rejects partial, unknown, and unsafe runtime configuration", () => {
    expect(() =>
      readAccountRuntimeConfig({ ACCOUNT_DATA_MODE: "database" }),
    ).toThrow(/DATABASE_URL/);
    expect(() =>
      readAccountRuntimeConfig({ ACCOUNT_DATA_MODE: "fixture" }),
    ).toThrow(/disabled or database/);
    expect(() =>
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "database",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://app.example.com",
      }),
    ).toThrow(/HTTPS/);
    expect(() =>
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "disabled",
        ACCOUNT_RATE_LIMIT_MODE: "redis",
        REDIS_URL: "redis://localhost:6379/0",
      }),
    ).toThrow(/ACCOUNT_DATA_MODE=database/);
    expect(() =>
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "database",
        ACCOUNT_RATE_LIMIT_MODE: "memory",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://localhost:3000",
      }),
    ).toThrow(/disabled or redis/);
    expect(() =>
      readAccountRuntimeConfig({
        ACCOUNT_DATA_MODE: "disabled",
        ACCOUNT_EXPORT_STORAGE_MODE: "supabase",
      }),
    ).toThrow(/ACCOUNT_DATA_MODE=database/);
  });

  it("starts and closes an explicitly selected lazy Redis budget client", async () => {
    const client: AccountRateLimitRedisClient = {
      status: "ready",
      connect: vi.fn(async () => undefined),
      eval: vi.fn(async () => [1, 0]),
      quit: vi.fn(async () => "OK"),
      disconnect: vi.fn(),
    };
    const runtime = createAccountApiRuntime(
      {
        ACCOUNT_DATA_MODE: "database",
        ACCOUNT_RATE_LIMIT_MODE: "redis",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://localhost:3000",
        REDIS_URL: "redis://localhost:6379/0",
        NODE_ENV: "test",
      },
      {
        createRedisClient(redisUrl) {
          expect(redisUrl).toBe("redis://localhost:6379/0");
          return client;
        },
      },
    );

    expect(runtime.options.accountMutationRateLimiter).toBeDefined();
    await runtime.start();
    await runtime.close();
    expect(client.connect).toHaveBeenCalledOnce();
    expect(client.quit).toHaveBeenCalledOnce();
  });

  it("fails startup and disconnects when the Redis budget store is unavailable", async () => {
    const unavailable = new Error("redis unavailable");
    const client: AccountRateLimitRedisClient = {
      status: "connecting",
      connect: vi.fn(async () => {
        throw unavailable;
      }),
      eval: vi.fn(async () => [1, 0]),
      quit: vi.fn(async () => "OK"),
      disconnect: vi.fn(),
    };
    const runtime = createAccountApiRuntime(
      {
        ACCOUNT_DATA_MODE: "database",
        ACCOUNT_RATE_LIMIT_MODE: "redis",
        DATABASE_URL: "postgresql://localhost:5432/summonstats",
        PUBLIC_WEB_ORIGIN: "http://localhost:3000",
        REDIS_URL: "redis://localhost:6379/0",
        NODE_ENV: "test",
      },
      { createRedisClient: () => client },
    );

    await expect(runtime.start()).rejects.toBe(unavailable);
    expect(client.disconnect).toHaveBeenCalledWith(false);
    expect(client.quit).not.toHaveBeenCalled();
    await runtime.close();
  });
});
