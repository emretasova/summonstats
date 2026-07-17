import type { GameAssetDescriptor } from "@summonstats/static-data";
import type { ReactNode } from "react";

import { GameAsset } from "../media/GameAsset";
import { Badge } from "../primitives/disclosure";

export function RiotIdSearchRecipe({ children }: { children: ReactNode }) {
  return <div className="ss-riot-search">{children}</div>;
}

export function RegionSelectorRecipe({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="ss-region-selector">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function GameAssetIcon({
  asset,
  fallback,
  label,
}: {
  asset: GameAssetDescriptor | null;
  fallback: GameAssetDescriptor;
  label: string;
}) {
  return (
    <span className="ss-asset-icon" title={label}>
      <GameAsset asset={asset} fallback={fallback} />
    </span>
  );
}

export function ChampionArtwork({
  asset,
  fallback,
  decorative = false,
}: {
  asset: GameAssetDescriptor | null;
  fallback: GameAssetDescriptor;
  decorative?: boolean;
}) {
  const selected = asset
    ? { ...asset, alt: decorative ? "" : asset.alt }
    : null;
  const safeFallback = {
    ...fallback,
    alt: decorative ? "" : fallback.alt,
  };
  return (
    <figure
      className="ss-champion-artwork"
      aria-hidden={decorative || undefined}
    >
      <GameAsset asset={selected} fallback={safeFallback} />
    </figure>
  );
}

export function RankEmblem({
  label,
  asset,
  fallback,
}: {
  label: string;
  asset?: GameAssetDescriptor | null;
  fallback?: GameAssetDescriptor;
}) {
  return (
    <span className="ss-rank-emblem">
      {fallback ? (
        <GameAsset asset={asset ?? null} fallback={fallback} />
      ) : null}
      <span>{label}</span>
    </span>
  );
}

export function RoleIndicator({ label }: { label: string }) {
  return <Badge tone="neutral">{label}</Badge>;
}

export function DataLabel({
  label,
  tone = "fact",
}: {
  label: string;
  tone?: "fact" | "calculation" | "approximate" | "editorial" | "ai";
}) {
  return (
    <span className={`ss-data-label ss-data-label--${tone}`}>{label}</span>
  );
}

export function FreshnessIndicator({
  freshness,
  label,
}: {
  freshness: "fresh" | "stale" | "refreshing";
  label: string;
}) {
  return (
    <span className="ss-freshness" data-freshness={freshness}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

export function SampleConfidenceBadge({
  sample,
  confidence,
  label,
}: {
  sample: string;
  confidence: "high" | "medium" | "low";
  label: string;
}) {
  return (
    <span className="ss-sample-confidence" data-confidence={confidence}>
      <strong>{label}</strong>
      <span>{sample}</span>
    </span>
  );
}

export function MetricCell({
  label,
  value,
  detail,
  metadata,
}: {
  label: string;
  value: string;
  detail?: string;
  metadata?: ReactNode;
}) {
  return (
    <article className="ss-metric-cell">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
      {metadata}
    </article>
  );
}

export function MatchRowRecipe({
  result,
  identity,
  statistics,
  assets,
  action,
}: {
  result: ReactNode;
  identity: ReactNode;
  statistics: ReactNode;
  assets?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <article className="ss-match-row-recipe">
      <div>{result}</div>
      <div>{identity}</div>
      <div>{statistics}</div>
      {assets ? <div>{assets}</div> : null}
      {action ? <div>{action}</div> : null}
    </article>
  );
}

export function BuildPath({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="ss-build-path" aria-label={label}>
      {children}
    </div>
  );
}

export function RuneComparison({
  label,
  primary,
  secondary,
}: {
  label: string;
  primary: ReactNode;
  secondary?: ReactNode;
}) {
  return (
    <div className="ss-rune-comparison" aria-label={label}>
      <div>{primary}</div>
      {secondary ? <div>{secondary}</div> : null}
    </div>
  );
}

export function FindingEvidenceBlock({
  title,
  finding,
  evidenceLabel,
  evidence,
}: {
  title: string;
  finding: ReactNode;
  evidenceLabel: string;
  evidence: ReactNode;
}) {
  return (
    <article className="ss-finding-evidence">
      <h3>{title}</h3>
      <div>{finding}</div>
      <section aria-label={evidenceLabel}>{evidence}</section>
    </article>
  );
}

export function VideoPreview({
  poster,
  title,
  sourceLabel,
  duration,
}: {
  poster: GameAssetDescriptor;
  title: string;
  sourceLabel: string;
  duration?: string;
}) {
  return (
    <figure className="ss-video-preview">
      <img
        src={poster.url}
        width={poster.width}
        height={poster.height}
        alt={poster.alt}
        loading="lazy"
        decoding="async"
      />
      <figcaption>
        <strong>{title}</strong>
        <span>{sourceLabel}</span>
        {duration ? <time>{duration}</time> : null}
      </figcaption>
    </figure>
  );
}

export function VersusSelector({
  first,
  versusLabel,
  second,
  controls,
}: {
  first: ReactNode;
  versusLabel: string;
  second: ReactNode;
  controls?: ReactNode;
}) {
  return (
    <div className="ss-versus-selector">
      <div>{first}</div>
      <strong>{versusLabel}</strong>
      <div>{second}</div>
      {controls ? <div>{controls}</div> : null}
    </div>
  );
}
