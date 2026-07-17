export type SurfaceFreshness = "fresh" | "stale" | "refreshing";

export type SurfaceState<T> =
  | { kind: "ready"; data: T; freshness: SurfaceFreshness }
  | { kind: "loading" | "queued" | "running" }
  | { kind: "empty" | "insufficient_sample" }
  | {
      kind:
        | "invalid_input"
        | "not_found"
        | "rate_limited"
        | "upstream_unavailable"
        | "deleted_or_suppressed"
        | "policy_disabled"
        | "capability_gated"
        | "unauthorized"
        | "signed_out"
        | "error";
      safeCode?: string;
    };

export type SurfaceStateKind = SurfaceState<unknown>["kind"];
export type SurfaceStateTone = "neutral" | "progress" | "warning" | "danger";

export function getSurfaceStateTone(kind: SurfaceStateKind): SurfaceStateTone {
  switch (kind) {
    case "loading":
    case "queued":
    case "running":
      return "progress";
    case "insufficient_sample":
    case "rate_limited":
    case "upstream_unavailable":
    case "policy_disabled":
    case "capability_gated":
      return "warning";
    case "invalid_input":
    case "not_found":
    case "deleted_or_suppressed":
    case "unauthorized":
    case "signed_out":
    case "error":
      return "danger";
    case "ready":
    case "empty":
      return "neutral";
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}
