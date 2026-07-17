import type {
  AccountExportArtifactRecord,
  AccountPrivacyJobClaim,
  AccountPrivacyJobRepository,
} from "@summonstats/database";

import type {
  AccountExportArtifact,
  AccountPrivacyWorkflowStore,
} from "./account-privacy";

export interface AccountPrivacyArtifactBuilder {
  build(request: AccountPrivacyJobClaim): Promise<AccountExportArtifact>;
}

export interface AccountPrivacyPurgeAdapter {
  purge(request: AccountPrivacyJobClaim): Promise<void>;
}

export function createDurableAccountPrivacyWorkflowStore(
  repository: AccountPrivacyJobRepository,
  dependencies: {
    artifactBuilder: AccountPrivacyArtifactBuilder;
    purgeAdapter: AccountPrivacyPurgeAdapter;
    leaseSeconds?: number;
  },
): AccountPrivacyWorkflowStore {
  const leaseSeconds = dependencies.leaseSeconds ?? 300;
  return {
    claim(requestId, deliveryId) {
      return repository.claim(requestId, { deliveryId, leaseSeconds });
    },
    async heartbeat(request) {
      await repository.extendLease(request, { leaseSeconds });
    },
    buildExport(request) {
      return dependencies.artifactBuilder.build(request);
    },
    completeExport(request, artifact) {
      return repository.completeExport(
        request,
        artifact satisfies AccountExportArtifactRecord,
      );
    },
    purgeApplicationAccount(request) {
      return dependencies.purgeAdapter.purge(request);
    },
    completeDeletion(request) {
      return repository.completeDeletion(request);
    },
    markFailed(request, failure) {
      return repository.markFailed(request, failure);
    },
  };
}
