import type { Confidence, SourceClass } from "@summonstats/contracts";
import type { ReactNode } from "react";

export * from "./design/registry";
export * from "./design/types";
export * from "./media/media";
export * from "./primitives/controls";
export * from "./primitives/data";
export * from "./primitives/disclosure";
export * from "./recipes/components";
export * from "./recipes/gaming";
export * from "./recipes/layouts";
export * from "./states/SurfaceStateView";
export * from "./states/StateMessages";
export * from "./states/surface-state";

export function DemoBanner({ label }: { label: string }) {
  return (
    <div className="demo-banner" role="status">
      <span className="demo-pulse" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ConfidenceBadge({
  level,
  label = level,
}: {
  level: Confidence;
  label?: string;
}) {
  return <span className={`confidence confidence-${level}`}>{label}</span>;
}

export function MetricCard({
  label,
  value,
  detail,
  trend,
  source = "derived",
}: {
  label: string;
  value: string;
  detail: string;
  trend?: string;
  source?: SourceClass;
}) {
  return (
    <article className="metric-card">
      <div className="metric-label-row">
        <p className="eyebrow">{label}</p>
        <span
          className="source-dot"
          data-source={source}
          title={source.replace("_", " ")}
        />
      </div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-detail-row">
        <span>{detail}</span>
        {trend ? <span className="metric-trend">{trend}</span> : null}
      </div>
    </article>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow accent">{eyebrow}</p>
        <h2>{title}</h2>
        {description ? (
          <p className="section-description">{description}</p>
        ) : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
