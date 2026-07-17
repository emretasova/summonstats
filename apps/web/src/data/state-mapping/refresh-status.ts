import type { RefreshJobStatus } from "@summonstats/contracts";
import type { SurfaceState } from "@summonstats/ui";

export function mapRefreshStatus(
  status: RefreshJobStatus,
): SurfaceState<RefreshJobStatus> {
  switch (status.state) {
    case "queued":
      return { kind: "queued" };
    case "running":
      return { kind: "running" };
    case "succeeded":
      return { kind: "ready", data: status, freshness: "fresh" };
    case "failed":
      return {
        kind: "error",
        safeCode: status.error?.code ?? "worker_task_failed",
      };
    case "expired":
      return { kind: "not_found", safeCode: "refresh_status_expired" };
    default: {
      const exhaustive: never = status.state;
      return exhaustive;
    }
  }
}
