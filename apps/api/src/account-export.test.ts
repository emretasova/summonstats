import type { AccountPrivacyDataRepository } from "@summonstats/database";
import {
  sealAccountExport,
  type PrivateObjectStore,
} from "@summonstats/privacy";
import { describe, expect, it, vi } from "vitest";

import { createAccountExportDownloadService } from "./account-export";
import { AccountDataUnavailableError } from "./account-boundaries";

const now = new Date("2030-07-15T10:00:00.000Z");
const expiresAt = new Date("2030-07-16T11:00:00.000Z");
const keyring = {
  currentVersion: 1,
  keys: new Map([[1, Buffer.alloc(32, 9)]]),
};

function repository(
  record: Awaited<
    ReturnType<AccountPrivacyDataRepository["getExportDownload"]>
  >,
) {
  return {
    buildExportSnapshot: vi.fn(),
    getExportDownload: vi.fn(async () => record),
    listExpiredExports: vi.fn(async () => []),
    markExportDeleted: vi.fn(async () => undefined),
    prepareAccountPurge: vi.fn(async () => ({ objectKeys: [] })),
    commitAccountPurge: vi.fn(async () => ({
      ownedRiotAccounts: 0,
      exportArtifacts: 0,
      rebuildJobs: 0,
    })),
  } as unknown as AccountPrivacyDataRepository;
}

describe("account export download service", () => {
  it("decrypts an owned unexpired artifact and returns only gzip bytes", async () => {
    const plaintext = Buffer.from("gzip-fixture");
    const sealed = sealAccountExport(plaintext, {
      requestId: "prq_api_export_01",
      expiresAt,
      keyring,
    });
    const store: PrivateObjectStore = {
      put: vi.fn(async () => undefined),
      get: vi.fn(async () => sealed.body),
      delete: vi.fn(async () => undefined),
    };
    const service = createAccountExportDownloadService(
      repository({
        objectKey: "account-exports/prq_api_export_01.ssae",
        ...sealed.metadata,
      }),
      store,
      keyring,
      () => now,
    );
    await expect(
      service.read("internal-user", "prq_api_export_01"),
    ).resolves.toEqual({
      body: plaintext,
      filename: "prq_api_export_01.json.gz",
      expiresAt,
    });
  });

  it("returns no record for another user and hides storage/decryption failures", async () => {
    const missing = createAccountExportDownloadService(
      repository(null),
      { put: vi.fn(), get: vi.fn(), delete: vi.fn() },
      keyring,
      () => now,
    );
    await expect(
      missing.read("other-user", "prq_api_export_01"),
    ).resolves.toBeNull();
    const unavailable = createAccountExportDownloadService(
      repository({
        requestId: "prq_api_export_01",
        objectKey: "account-exports/prq_api_export_01.ssae",
        expiresAt,
        contentSha256: "a".repeat(64),
        byteLength: 100,
        keyVersion: 1,
      }),
      {
        put: vi.fn(),
        get: vi.fn(async () => {
          throw new Error("unsafe-storage-detail");
        }),
        delete: vi.fn(),
      },
      keyring,
      () => now,
    );
    await expect(
      unavailable.read("internal-user", "prq_api_export_01"),
    ).rejects.toBeInstanceOf(AccountDataUnavailableError);
  });
});
