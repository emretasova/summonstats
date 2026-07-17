import { describe, expect, it, vi } from "vitest";

import {
  AccountPrivacyWorkflowExecutionError,
  executeAccountPrivacyWorkflow,
  type AccountPrivacyClaim,
  type AccountPrivacyWorkflowStore,
} from "./account-privacy";

function workflowStore(
  request: AccountPrivacyClaim,
): AccountPrivacyWorkflowStore {
  return {
    claim: vi.fn(async () => ({ state: "claimed" as const, request })),
    buildExport: vi.fn(async () => ({
      objectKey: `account-exports/${request.requestId}.json.gz`,
      expiresAt: new Date("2026-07-16T00:00:00.000Z"),
      contentSha256: "a".repeat(64),
      byteLength: 128,
      keyVersion: 1,
    })),
    heartbeat: vi.fn(async () => undefined),
    completeExport: vi.fn(async () => undefined),
    purgeApplicationAccount: vi.fn(async () => undefined),
    completeDeletion: vi.fn(async () => undefined),
    markFailed: vi.fn(async () => undefined),
  };
}

function privacyClaim(
  requestId: string,
  requestType: "export" | "delete",
): AccountPrivacyClaim {
  return {
    jobRunId: "00000000-0000-4000-8000-000000000001",
    requestId,
    userId: "internal-user-id",
    requestType,
    attempt: 1,
    maxAttempts: 5,
    leaseToken: "fixture-lease-token",
  };
}

describe("account privacy workflow", () => {
  it("builds and records a short-lived export artifact", async () => {
    const request = privacyClaim("prq_01JZ8WQ4H8N5V2K3", "export");
    const store = workflowStore(request);

    await expect(
      executeAccountPrivacyWorkflow(
        request.requestId,
        store,
        new Date("2026-07-15T00:00:00.000Z"),
      ),
    ).resolves.toEqual({ state: "completed", requestType: "export" });
    expect(store.buildExport).toHaveBeenCalledWith(request);
    expect(store.completeExport).toHaveBeenCalledOnce();
    expect(store.purgeApplicationAccount).not.toHaveBeenCalled();
  });

  it("purges application-account data before marking deletion complete", async () => {
    const request = privacyClaim("prq_01JZ8WQ4H8N5V2K4", "delete");
    const calls: string[] = [];
    const store = workflowStore(request);
    store.purgeApplicationAccount = vi.fn(async () => {
      calls.push("purge");
    });
    store.completeDeletion = vi.fn(async () => {
      calls.push("complete");
    });

    await expect(
      executeAccountPrivacyWorkflow(request.requestId, store),
    ).resolves.toEqual({ state: "completed", requestType: "delete" });
    expect(calls).toEqual(["purge", "complete"]);
    expect(store.buildExport).not.toHaveBeenCalled();
  });

  it("does not repeat completed or concurrently claimed work", async () => {
    const completed = workflowStore(
      privacyClaim("prq_01JZ8WQ4H8N5V2K5", "delete"),
    );
    completed.claim = vi.fn(async () => ({ state: "completed" as const }));
    const busy = workflowStore(privacyClaim("prq_01JZ8WQ4H8N5V2K6", "export"));
    busy.claim = vi.fn(async () => ({ state: "busy" as const }));

    await expect(
      executeAccountPrivacyWorkflow("prq_01JZ8WQ4H8N5V2K5", completed),
    ).resolves.toEqual({ state: "duplicate" });
    await expect(
      executeAccountPrivacyWorkflow("prq_01JZ8WQ4H8N5V2K6", busy),
    ).resolves.toEqual({ state: "busy" });
  });

  it("records only a safe fingerprint when external processing fails", async () => {
    const request = privacyClaim("prq_01JZ8WQ4H8N5V2K7", "export");
    const store = workflowStore(request);
    const unsafeMessage = "object-store-secret-response";
    store.buildExport = vi.fn(async () => {
      throw new Error(unsafeMessage);
    });

    await expect(
      executeAccountPrivacyWorkflow(request.requestId, store),
    ).rejects.toBeInstanceOf(AccountPrivacyWorkflowExecutionError);
    expect(store.markFailed).toHaveBeenCalledOnce();
    expect(
      JSON.stringify(vi.mocked(store.markFailed).mock.calls),
    ).not.toContain(unsafeMessage);
  });
});
