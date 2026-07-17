import { createHash } from "node:crypto";

import type {
  AccountPrivacyJobClaim,
  AccountPrivacyJobFailure,
} from "@summonstats/database";

export type AccountPrivacyClaim = AccountPrivacyJobClaim;

export interface AccountExportArtifact {
  objectKey: string;
  expiresAt: Date;
  contentSha256: string;
  byteLength: number;
  keyVersion: number;
}

export interface AccountPrivacyWorkflowStore {
  claim(
    requestId: string,
    deliveryId?: string,
  ): Promise<
    | { state: "claimed"; request: AccountPrivacyClaim }
    | { state: "completed" }
    | { state: "busy" }
    | { state: "terminal" }
  >;
  heartbeat(request: AccountPrivacyClaim): Promise<void>;
  buildExport(request: AccountPrivacyClaim): Promise<AccountExportArtifact>;
  completeExport(
    request: AccountPrivacyClaim,
    artifact: AccountExportArtifact,
  ): Promise<void>;
  purgeApplicationAccount(request: AccountPrivacyClaim): Promise<void>;
  completeDeletion(request: AccountPrivacyClaim): Promise<void>;
  markFailed(
    request: AccountPrivacyClaim,
    failure: AccountPrivacyJobFailure,
  ): Promise<unknown>;
}

export type AccountPrivacyWorkflowResult =
  | { state: "completed"; requestType: "export" | "delete" }
  | { state: "duplicate" }
  | { state: "busy" }
  | { state: "terminal" };

export class AccountPrivacyWorkflowExecutionError extends Error {
  constructor() {
    super("Account privacy workflow execution failed.");
    this.name = "AccountPrivacyWorkflowExecutionError";
  }
}

function safeFailure(error: unknown): AccountPrivacyJobFailure {
  const errorClass = error instanceof Error ? error.name : typeof error;
  return {
    safeErrorCode: "account_privacy_task_failed",
    errorFingerprint: createHash("sha256").update(errorClass).digest("hex"),
  };
}

export async function executeAccountPrivacyWorkflow(
  requestId: string,
  store: AccountPrivacyWorkflowStore,
  now: Date = new Date(),
  deliveryId?: string,
  heartbeatIntervalMs = 20_000,
): Promise<AccountPrivacyWorkflowResult> {
  if (!/^prq_[A-Za-z0-9_-]{8,64}$/.test(requestId)) {
    throw new Error("Account privacy workflow requires an opaque request ID.");
  }

  const claim = await store.claim(requestId, deliveryId);
  if (claim.state === "completed") return { state: "duplicate" };
  if (claim.state === "busy") return { state: "busy" };
  if (claim.state === "terminal") return { state: "terminal" };

  if (claim.request.requestId !== requestId) {
    throw new Error("Claimed privacy request does not match the requested ID.");
  }

  if (
    !Number.isInteger(heartbeatIntervalMs) ||
    heartbeatIntervalMs < 1_000 ||
    heartbeatIntervalMs > 60_000
  ) {
    throw new Error("Privacy heartbeat interval must be from 1 to 60 seconds.");
  }

  let heartbeatError: unknown;
  let heartbeatPromise: Promise<void> | null = null;
  const heartbeat = () => {
    if (heartbeatError) return Promise.resolve();
    if (heartbeatPromise) return heartbeatPromise;
    heartbeatPromise = store
      .heartbeat(claim.request)
      .catch((error: unknown) => {
        heartbeatError = error;
      })
      .finally(() => {
        heartbeatPromise = null;
      });
    return heartbeatPromise;
  };
  const timer = setInterval(() => void heartbeat(), heartbeatIntervalMs);
  timer.unref();

  try {
    await heartbeat();
    if (heartbeatError) throw heartbeatError;
    if (claim.request.requestType === "export") {
      const artifact = await store.buildExport(claim.request);
      await heartbeat();
      if (heartbeatError) throw heartbeatError;
      if (
        !artifact.objectKey ||
        artifact.objectKey.includes("..") ||
        artifact.expiresAt.getTime() <= now.getTime() ||
        !/^[a-f0-9]{64}$/.test(artifact.contentSha256) ||
        !Number.isInteger(artifact.byteLength) ||
        artifact.byteLength < 1 ||
        !Number.isInteger(artifact.keyVersion) ||
        artifact.keyVersion < 1
      ) {
        throw new Error("Account export artifact metadata is invalid.");
      }
      await store.completeExport(claim.request, artifact);
      return { state: "completed", requestType: "export" };
    }

    await store.purgeApplicationAccount(claim.request);
    await heartbeat();
    if (heartbeatError) throw heartbeatError;
    await store.completeDeletion(claim.request);
    return { state: "completed", requestType: "delete" };
  } catch (error) {
    try {
      await store.markFailed(claim.request, safeFailure(error));
    } catch {
      // A lost lease is already durable evidence that another worker owns the
      // claim. Never overwrite or expose that worker's state.
    }
    throw new AccountPrivacyWorkflowExecutionError();
  } finally {
    clearInterval(timer);
  }
}
