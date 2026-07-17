import { gameAssetFallback } from "@summonstats/static-data";
import {
  Badge,
  CapabilityGate,
  ConfidenceBadge,
  GameAsset,
  SourceMetadata,
  SpecialistScore,
} from "@summonstats/ui";
import { ArrowLeft, ArrowUpRight, Info } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { Locale } from "@summonstats/contracts";
import {
  formatConfidence,
  formatRole,
  formatSource,
  getPublicCopy,
} from "@web/localization/public-copy";
import type {
  ChampionViewModel,
  GameIconViewModel,
  MatchRowViewModel,
  MetricViewModel,
  SpecialistRowViewModel,
} from "@web/view-models/public";

export function GameIcon({ icon }: { icon: GameIconViewModel }) {
  return (
    <span className="ss-game-icon" title={icon.name}>
      <GameAsset
        asset={icon.asset}
        fallback={{ ...gameAssetFallback, alt: icon.name }}
      />
      <span className="sr-only">{icon.name}</span>
    </span>
  );
}

export function GameIconRow({
  icons,
  label,
}: {
  icons: readonly GameIconViewModel[];
  label: string;
}) {
  return (
    <span className="ss-public-item-row" aria-label={label}>
      {icons.map((icon, index) => (
        <GameIcon icon={icon} key={`${icon.id}:${index}`} />
      ))}
    </span>
  );
}

export function ChampionAsset({
  champion,
  size = "medium",
  splash = false,
}: {
  champion: ChampionViewModel;
  size?: "small" | "medium" | "large";
  splash?: boolean;
}) {
  return (
    <GameAsset
      asset={splash ? champion.splash : champion.icon}
      fallback={{ ...gameAssetFallback, alt: champion.name }}
      className={`ss-champion-asset ss-champion-asset--${size}${splash ? " ss-champion-asset--splash" : ""}`}
    />
  );
}

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link className="ss-back-link" href={href}>
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </Link>
  );
}

export function MetricGrid({
  metrics,
  locale,
}: {
  metrics: readonly MetricViewModel[];
  locale: Locale;
}) {
  const copy = getPublicCopy(locale);
  return (
    <div className="ss-public-metric-grid">
      {metrics.map((metric) => (
        <article
          className="ss-public-metric"
          key={`${metric.label}:${metric.value}`}
        >
          <header>
            <span>{metric.label}</span>
            <i
              data-source={metric.source}
              title={formatSource(locale, metric.source)}
            />
          </header>
          <strong>{metric.value}</strong>
          <p>{metric.detail}</p>
          {metric.sample || metric.confidence || metric.method ? (
            <details>
              <summary>{copy.common.method}</summary>
              <SourceMetadata
                source={formatSource(locale, metric.source)}
                sample={metric.sample}
                confidence={metric.confidence}
                method={metric.method}
                labels={{
                  source: copy.common.source,
                  sample: copy.common.sample,
                  confidence: copy.common.confidence,
                  method: copy.common.method,
                  freshness: copy.common.freshness,
                }}
              />
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}

export function MatchRows({
  matches,
  locale,
  base = "",
}: {
  matches: readonly MatchRowViewModel[];
  locale: Locale;
  base?: string;
}) {
  return (
    <div className="ss-public-match-list">
      {matches.map((match) => (
        <Link
          className={`ss-public-match-row ss-public-match-row--${match.result}`}
          href={`${base}/${locale}/match/${match.id}${
            match.focusPlayerId
              ? `?playerId=${encodeURIComponent(match.focusPlayerId)}`
              : ""
          }`}
          key={match.id}
        >
          <span className="ss-public-match-result">
            <i />
            <strong>{match.resultLabel}</strong>
            <small>{match.duration}</small>
          </span>
          <ChampionAsset champion={match.champion} size="small" />
          <span>
            <strong>{match.champion.name}</strong>
            <small>
              {formatRole(locale, match.role)} · {match.patch}
            </small>
          </span>
          <span>
            <strong>{match.kda}</strong>
            <small>K / D / A</small>
          </span>
          <span>
            <strong>{match.creepScore}</strong>
            <small>CS</small>
          </span>
          <GameIconRow
            icons={match.items}
            label={locale === "tr" ? "Gözlemlenen eşyalar" : "Observed items"}
          />
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}

export function SpecialistTable({
  specialists,
  locale,
  compact = false,
  base = "",
}: {
  specialists: readonly SpecialistRowViewModel[];
  locale: Locale;
  compact?: boolean;
  base?: string;
}) {
  return (
    <div className="ss-specialist-table" data-compact={compact || undefined}>
      {specialists.map((specialist, index) => (
        <Link
          href={`${base}/${locale}/specialists/${specialist.playerId}`}
          key={specialist.playerId}
        >
          <span className="ss-specialist-index">
            {String(index + 1).padStart(2, "0")}
          </span>
          <ChampionAsset champion={specialist.champion} size="small" />
          <span className="ss-specialist-identity">
            <strong>{specialist.riotId}</strong>
            <small>
              {specialist.champion.name} · {formatRole(locale, specialist.role)}
            </small>
          </span>
          <Badge>{specialist.platform}</Badge>
          <span className="ss-specialist-rank">{specialist.officialRank}</span>
          <span>
            <strong>{specialist.sample}</strong>
            <small>{locale === "tr" ? " maç" : " matches"}</small>
          </span>
          <span>
            <strong>{specialist.winRate}</strong>
            <small>{locale === "tr" ? " gözlemlenen" : " observed"}</small>
          </span>
          <SpecialistScore
            score={specialist.score}
            label="index"
            size="small"
          />
          <ConfidenceBadge
            level={specialist.confidence}
            label={formatConfidence(locale, specialist.confidence)}
          />
        </Link>
      ))}
    </div>
  );
}

export function UnsupportedSection({
  title,
  description,
  safeCode,
}: {
  title: string;
  description: string;
  safeCode: string;
}) {
  return (
    <CapabilityGate
      title={title}
      description={description}
      safeCode={safeCode}
    />
  );
}

export function Limitations({
  title,
  items,
}: {
  title: string;
  items: readonly string[];
}) {
  if (items.length === 0) return null;
  return (
    <aside className="ss-limitations" role="note">
      <Info size={17} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
