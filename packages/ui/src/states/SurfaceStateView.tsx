import type { ReactNode } from "react";

import { getSurfaceStateTone, type SurfaceState } from "./surface-state";

export function SurfaceStateView<T>({
  state,
  labels,
  children,
}: {
  state: SurfaceState<T>;
  labels: Partial<Record<SurfaceState<T>["kind"], string>>;
  children: (data: T, freshness: "fresh" | "stale" | "refreshing") => ReactNode;
}) {
  if (state.kind === "ready") return children(state.data, state.freshness);
  const label = labels[state.kind] ?? state.kind.replaceAll("_", " ");
  const tone = getSurfaceStateTone(state.kind);
  const isProgress = ["loading", "queued", "running"].includes(state.kind);
  return (
    <section
      className={`ss-state ss-state--${tone}`}
      role={tone === "danger" ? "alert" : "status"}
      aria-live={isProgress ? "polite" : undefined}
      data-state={state.kind}
    >
      <strong>{label}</strong>
      {"safeCode" in state && state.safeCode ? (
        <code className="ss-state__code">{state.safeCode}</code>
      ) : null}
    </section>
  );
}
