import type { AccountPrivacyDataRepository } from "@summonstats/database";
import {
  openAccountExport,
  type AccountExportKeyring,
  type PrivateObjectStore,
} from "@summonstats/privacy";

import {
  AccountDataUnavailableError,
  type AccountExportDownloadService,
} from "./account-boundaries.js";

export function createAccountExportDownloadService(
  repository: AccountPrivacyDataRepository,
  objectStore: PrivateObjectStore,
  keyring: AccountExportKeyring,
  now: () => Date = () => new Date(),
): AccountExportDownloadService {
  return {
    async read(userId, requestId) {
      const requestedAt = now();
      const record = await repository.getExportDownload(
        userId,
        requestId,
        requestedAt,
      );
      if (!record) return null;
      try {
        const sealed = await objectStore.get(record.objectKey);
        const body = openAccountExport(
          sealed,
          {
            requestId: record.requestId,
            expiresAt: record.expiresAt,
            contentSha256: record.contentSha256,
            byteLength: record.byteLength,
            keyVersion: record.keyVersion,
          },
          keyring,
          requestedAt,
        );
        return {
          body,
          filename: `${record.requestId}.json.gz`,
          expiresAt: record.expiresAt,
        };
      } catch {
        throw new AccountDataUnavailableError();
      }
    },
  };
}
