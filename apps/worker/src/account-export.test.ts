import { gunzip } from "node:zlib";
import { promisify } from "node:util";

import type {
  AccountExportSnapshot,
  AccountPrivacyDataRepository,
  AccountPrivacyJobClaim,
} from "@summonstats/database";
import {
  openAccountExport,
  type PrivateObjectStore,
} from "@summonstats/privacy";
import { describe, expect, it, vi } from "vitest";

import {
  cleanupExpiredAccountExports,
  createAccountPrivacyPurgeAdapter,
  createEncryptedAccountExportArtifactBuilder,
} from "./account-export";

const gunzipAsync = promisify(gunzip);
const now = new Date("2030-07-15T10:00:00.000Z");
const keyring = {
  currentVersion: 1,
  keys: new Map([[1, Buffer.alloc(32, 7)]]),
};

function request(requestType: "export" | "delete"): AccountPrivacyJobClaim {
  return {
    jobRunId: "00000000-0000-4000-8000-000000000001",
    requestId: `prq_artifact_${requestType}_01`,
    userId: "00000000-0000-4000-8000-000000000002",
    requestType,
    attempt: 1,
    maxAttempts: 5,
    leaseToken: "opaque-lease",
  };
}

function snapshot(): AccountExportSnapshot {
  return {
    schemaVersion: "account-export-v3",
    generatedAt: now.toISOString(),
    account: {
      userId: "usr_artifact_fixture_01",
      email: "fixture@example.com",
      name: null,
      emailVerified: true,
      locale: "en",
      timezone: "UTC",
      createdAt: now.toISOString(),
    },
    preferences: { analyticsConsent: false, productEmailConsent: false },
    savedPlayers: [],
    savedMatchups: [],
    devices: [],
    roles: [],
    privacyRequests: [],
    personalAnalysis: {
      reports: [],
      findings: [],
      explanations: [],
      scores: [],
      goals: [],
      weeklySummaries: [],
    },
  };
}

function repository() {
  return {
    buildExportSnapshot: vi.fn(async () => snapshot()),
    getExportDownload: vi.fn(async () => null),
    listExpiredExports: vi.fn(async () => [
      {
        requestId: "prq_expired_fixture_01",
        objectKey: "account-exports/old.ssae",
      },
    ]),
    markExportDeleted: vi.fn(async () => undefined),
    prepareAccountPurge: vi.fn(async () => ({
      objectKeys: ["account-exports/one.ssae", "account-exports/two.ssae"],
    })),
    commitAccountPurge: vi.fn(async () => ({
      ownedRiotAccounts: 0,
      exportArtifacts: 2,
      rebuildJobs: 0,
    })),
  } satisfies AccountPrivacyDataRepository;
}

describe("encrypted account export lifecycle adapters", () => {
  it("stores only an authenticated encrypted gzip envelope", async () => {
    const data = repository();
    let stored: Buffer | null = null;
    const objects: PrivateObjectStore = {
      put: vi.fn(async (_key, body) => {
        stored = Buffer.from(body);
      }),
      get: vi.fn(async () => Buffer.alloc(0)),
      delete: vi.fn(async () => undefined),
    };
    const artifact = await createEncryptedAccountExportArtifactBuilder(
      data,
      objects,
      keyring,
      { now: () => now },
    ).build(request("export"));
    expect(artifact).toMatchObject({
      objectKey: "account-exports/prq_artifact_export_01.ssae",
      keyVersion: 1,
      expiresAt: new Date("2030-07-16T10:00:00.000Z"),
    });
    expect(stored).not.toBeNull();
    const compressed = openAccountExport(
      stored!,
      {
        requestId: "prq_artifact_export_01",
        expiresAt: artifact.expiresAt,
        contentSha256: artifact.contentSha256,
        byteLength: artifact.byteLength,
        keyVersion: artifact.keyVersion,
      },
      keyring,
      now,
    );
    const decoded = JSON.parse(
      (await gunzipAsync(compressed)).toString("utf8"),
    );
    expect(decoded).toMatchObject({ schemaVersion: "account-export-v3" });
    expect(stored!.toString("utf8")).not.toContain("fixture@example.com");
  });

  it("deletes every export object before committing an idempotent purge", async () => {
    const calls: string[] = [];
    const data = repository();
    data.commitAccountPurge = vi.fn(async () => {
      calls.push("commit");
      return { ownedRiotAccounts: 0, exportArtifacts: 2, rebuildJobs: 0 };
    });
    const objects: PrivateObjectStore = {
      put: vi.fn(async () => undefined),
      get: vi.fn(async () => Buffer.alloc(0)),
      delete: vi.fn(async (key) => {
        calls.push(`delete:${key}`);
      }),
    };
    await createAccountPrivacyPurgeAdapter(data, objects).purge(
      request("delete"),
    );
    expect(calls).toEqual([
      "delete:account-exports/one.ssae",
      "delete:account-exports/two.ssae",
      "commit",
    ]);
  });

  it("removes expired objects before clearing their durable references", async () => {
    const calls: string[] = [];
    const data = repository();
    data.markExportDeleted = vi.fn(async () => {
      calls.push("mark");
    });
    const objects: PrivateObjectStore = {
      put: vi.fn(async () => undefined),
      get: vi.fn(async () => Buffer.alloc(0)),
      delete: vi.fn(async () => {
        calls.push("delete");
      }),
    };
    await expect(
      cleanupExpiredAccountExports(data, objects, now),
    ).resolves.toBe(1);
    expect(calls).toEqual(["delete", "mark"]);
  });
});
