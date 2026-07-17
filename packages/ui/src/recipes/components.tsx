import type { ReactNode } from "react";

import { Badge } from "../primitives/disclosure";

export function DataPanel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="ss-data-panel">
      <header>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function MetricTile({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <article className="ss-metric-tile">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </article>
  );
}

export function EvidenceFinding({
  title,
  evidence,
  confidence,
  children,
}: {
  title: string;
  evidence: string;
  confidence: "high" | "medium" | "low";
  children: ReactNode;
}) {
  return (
    <article className="ss-finding">
      <header>
        <h3>{title}</h3>
        <Badge tone={confidence === "high" ? "positive" : "warning"}>
          {confidence}
        </Badge>
      </header>
      <div>{children}</div>
      <footer>{evidence}</footer>
    </article>
  );
}

export function SourceMetadata({
  source,
  sample,
  confidence,
  method,
  freshness,
  labels,
}: {
  source: string;
  sample?: string;
  confidence?: string;
  method?: string;
  freshness?: string;
  labels: {
    source: string;
    sample: string;
    confidence: string;
    method: string;
    freshness: string;
  };
}) {
  return (
    <dl className="ss-source-metadata">
      <div>
        <dt>{labels.source}</dt>
        <dd>{source}</dd>
      </div>
      {sample ? (
        <div>
          <dt>{labels.sample}</dt>
          <dd>{sample}</dd>
        </div>
      ) : null}
      {confidence ? (
        <div>
          <dt>{labels.confidence}</dt>
          <dd>{confidence}</dd>
        </div>
      ) : null}
      {method ? (
        <div>
          <dt>{labels.method}</dt>
          <dd>{method}</dd>
        </div>
      ) : null}
      {freshness ? (
        <div>
          <dt>{labels.freshness}</dt>
          <dd>{freshness}</dd>
        </div>
      ) : null}
    </dl>
  );
}

export function SpecialistScore({
  score,
  label,
  size = "large",
}: {
  score: number;
  label: string;
  size?: "small" | "large";
}) {
  const normalized = Math.max(0, Math.min(100, score));
  return (
    <div
      className={`ss-specialist-score ss-specialist-score--${size}`}
      role="img"
      aria-label={`${label}: ${normalized.toFixed(1)} / 100`}
      style={{ "--ss-score": `${normalized}%` } as React.CSSProperties}
    >
      <div>
        <strong>{normalized.toFixed(1)}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
