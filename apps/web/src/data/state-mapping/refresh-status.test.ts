import { describe, expect, it } from "vitest";

import type { RefreshJobStatus } from "@summonstats/contracts";
import { mapRefreshStatus } from "./refresh-status";

const base = {
  statusId: "sts_405c10e5ecf544c5bf2325763b84e076",
  submittedAt: "2026-07-16T05:10:00.000Z",
  updatedAt: "2026-07-16T05:10:33.000Z",
} satisfies Omit<RefreshJobStatus, "state">;

describe("refresh status state mapping", () => {
  it("maps worker failure to a safe error state", () => {
    const state = mapRefreshStatus({
      ...base,
      state: "failed",
      error: { code: "worker_task_failed", messageKey: "refresh.failed" },
    });
    expect(state).toEqual({ kind: "error", safeCode: "worker_task_failed" });
  });

  it("keeps successful contract data in the ready branch", () => {
    const status: RefreshJobStatus = {
      ...base,
      state: "succeeded",
      resourceId: "ply_405c10e5ecf544c5bf2325763b84e076",
    };
    expect(mapRefreshStatus(status)).toMatchObject({
      kind: "ready",
      data: status,
    });
  });
});
