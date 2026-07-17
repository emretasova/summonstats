import type {
  AccountPrivacyJobClaim,
  AccountPrivacyJobRepository,
} from "@summonstats/database";
import { describe, expect, it, vi } from "vitest";

import { createDurableAccountPrivacyWorkflowStore } from "./account-privacy-durable";
import { executeAccountPrivacyWorkflow } from "./account-privacy";

function claim(requestType: "export" | "delete"): AccountPrivacyJobClaim {
  return {
    jobRunId: "00000000-0000-4000-8000-000000000001",
    requestId: `prq_durable_${requestType}_fixture`,
    userId: "internal-user-id",
    requestType,
    attempt: 1,
    maxAttempts: 5,
    leaseToken: "opaque-lease-token",
  };
}

function repository(request: AccountPrivacyJobClaim) {
  return {
    claim: vi.fn(async () => ({ state: "claimed" as const, request })),
    completeExport: vi.fn(async () => undefined),
    completeDeletion: vi.fn(async () => undefined),
    extendLease: vi.fn(async () => new Date("2026-07-15T00:05:00.000Z")),
    markFailed: vi.fn(async () => ({
      state: "retry_scheduled" as const,
      availableAt: new Date("2026-07-15T00:00:01.000Z"),
    })),
  } satisfies AccountPrivacyJobRepository;
}

describe("durable account privacy workflow adapter", () => {
  it("records export completion only after the artifact builder succeeds", async () => {
    const request = claim("export");
    const jobRepository = repository(request);
    const artifactBuilder = {
      build: vi.fn(async () => ({
        objectKey: "account-exports/durable-fixture.json.gz",
        expiresAt: new Date("2026-07-16T00:00:00.000Z"),
        contentSha256: "a".repeat(64),
        byteLength: 128,
        keyVersion: 1,
      })),
    };
    const purgeAdapter = { purge: vi.fn(async () => undefined) };
    const store = createDurableAccountPrivacyWorkflowStore(jobRepository, {
      artifactBuilder,
      purgeAdapter,
    });

    await expect(
      executeAccountPrivacyWorkflow(
        request.requestId,
        store,
        new Date("2026-07-15T00:00:00.000Z"),
      ),
    ).resolves.toEqual({ state: "completed", requestType: "export" });
    expect(jobRepository.completeExport).toHaveBeenCalledWith(
      request,
      expect.objectContaining({
        objectKey: "account-exports/durable-fixture.json.gz",
      }),
    );
    expect(purgeAdapter.purge).not.toHaveBeenCalled();
  });

  it("records deletion completion only after the purge adapter succeeds", async () => {
    const request = claim("delete");
    const jobRepository = repository(request);
    const artifactBuilder = {
      build: vi.fn(async () => {
        throw new Error("not used");
      }),
    };
    const purgeAdapter = { purge: vi.fn(async () => undefined) };
    const store = createDurableAccountPrivacyWorkflowStore(jobRepository, {
      artifactBuilder,
      purgeAdapter,
    });

    await expect(
      executeAccountPrivacyWorkflow(request.requestId, store),
    ).resolves.toEqual({ state: "completed", requestType: "delete" });
    expect(purgeAdapter.purge).toHaveBeenCalledWith(request);
    expect(jobRepository.completeDeletion).toHaveBeenCalledWith(request);
    expect(artifactBuilder.build).not.toHaveBeenCalled();
  });
});
