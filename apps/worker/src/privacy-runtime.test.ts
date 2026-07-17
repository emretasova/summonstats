import type { Job } from "bullmq";
import { describe, expect, it } from "vitest";

import {
  parsePrivacyDelivery,
  readPrivacyWorkerConfig,
} from "./privacy-runtime";

const keyring = JSON.stringify({ 1: Buffer.alloc(32, 1).toString("base64") });

describe("privacy worker runtime gate", () => {
  it("is disabled by default without touching credentials", () => {
    expect(readPrivacyWorkerConfig({})).toEqual({ mode: "disabled" });
  });

  it("requires the complete TLS-backed live runtime configuration", () => {
    const config = readPrivacyWorkerConfig({
      PRIVACY_WORKER_MODE: "live",
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:fixture@db.example.com/summonstats",
      REDIS_URL: "rediss://user:fixture@cache.example.com:6379/0",
      ACCOUNT_EXPORT_STORAGE_MODE: "supabase",
      ACCOUNT_EXPORT_STORAGE_URL: "https://project.supabase.co",
      ACCOUNT_EXPORT_STORAGE_BUCKET: "account-exports",
      ACCOUNT_EXPORT_STORAGE_SERVICE_KEY: "fixture-service-role-key-value",
      ACCOUNT_EXPORT_KEYRING: keyring,
      ACCOUNT_EXPORT_CURRENT_KEY_VERSION: "1",
      PRIVACY_WORKER_CONCURRENCY: "8",
    });
    expect(config).toMatchObject({ mode: "live", concurrency: 8 });
    expect(() =>
      readPrivacyWorkerConfig({ PRIVACY_WORKER_MODE: "live" }),
    ).toThrow(/ACCOUNT_EXPORT_STORAGE_MODE/);
  });

  it("accepts only exact opaque prepared BullMQ deliveries", () => {
    const idempotencyKey = "a".repeat(64);
    expect(
      parsePrivacyDelivery({
        id: `ss-${idempotencyKey}`,
        name: "account.export",
        data: {
          requestId: "prq_runtime_fixture_01",
          idempotencyKey,
          methodVersion: "account-privacy-v1",
        },
      } as Pick<Job, "id" | "name" | "data">),
    ).toEqual({
      requestId: "prq_runtime_fixture_01",
      idempotencyKey,
      methodVersion: "account-privacy-v1",
    });
    expect(() =>
      parsePrivacyDelivery({
        id: "wrong",
        name: "account.export",
        data: {
          requestId: "prq_runtime_fixture_01",
          idempotencyKey,
          methodVersion: "account-privacy-v1",
        },
      } as Pick<Job, "id" | "name" | "data">),
    ).toThrow(/invalid/);
  });
});
