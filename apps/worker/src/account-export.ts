import { gzip } from "node:zlib";
import { promisify } from "node:util";

import type {
  AccountPrivacyDataRepository,
  AccountPrivacyJobClaim,
} from "@summonstats/database";
import {
  sealAccountExport,
  type AccountExportKeyring,
  type PrivateObjectStore,
} from "@summonstats/privacy";

import type {
  AccountPrivacyArtifactBuilder,
  AccountPrivacyPurgeAdapter,
} from "./account-privacy-durable";

const gzipAsync = promisify(gzip);

export function createEncryptedAccountExportArtifactBuilder(
  repository: AccountPrivacyDataRepository,
  objectStore: PrivateObjectStore,
  keyring: AccountExportKeyring,
  options: { now?: () => Date; retentionHours?: number } = {},
): AccountPrivacyArtifactBuilder {
  const now = options.now ?? (() => new Date());
  const retentionHours = options.retentionHours ?? 24;
  if (
    !Number.isInteger(retentionHours) ||
    retentionHours < 1 ||
    retentionHours > 168
  ) {
    throw new Error("Account export retention must be from 1 to 168 hours.");
  }
  return {
    async build(request) {
      const generatedAt = now();
      const snapshot = await repository.buildExportSnapshot(
        request,
        generatedAt,
      );
      const compressed = await gzipAsync(
        Buffer.from(JSON.stringify(snapshot), "utf8"),
        { level: 9 },
      );
      const expiresAt = new Date(
        generatedAt.getTime() + retentionHours * 60 * 60 * 1_000,
      );
      const sealed = sealAccountExport(compressed, {
        requestId: request.requestId,
        expiresAt,
        keyring,
      });
      const objectKey = `account-exports/${request.requestId}.ssae`;
      await objectStore.put(objectKey, sealed.body);
      return { objectKey, ...sealed.metadata };
    },
  };
}

export function createAccountPrivacyPurgeAdapter(
  repository: AccountPrivacyDataRepository,
  objectStore: PrivateObjectStore,
): AccountPrivacyPurgeAdapter {
  return {
    async purge(request: AccountPrivacyJobClaim) {
      const preparation = await repository.prepareAccountPurge(request);
      for (const objectKey of preparation.objectKeys) {
        await objectStore.delete(objectKey);
      }
      await repository.commitAccountPurge(request);
    },
  };
}

export async function cleanupExpiredAccountExports(
  repository: AccountPrivacyDataRepository,
  objectStore: PrivateObjectStore,
  now = new Date(),
  limit = 25,
): Promise<number> {
  const expired = await repository.listExpiredExports(now, limit);
  for (const artifact of expired) {
    await objectStore.delete(artifact.objectKey);
    await repository.markExportDeleted(
      artifact.requestId,
      artifact.objectKey,
      now,
    );
  }
  return expired.length;
}
