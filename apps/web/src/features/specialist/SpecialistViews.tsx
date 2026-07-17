import {
  CapabilityGate,
  ConfidenceBadge,
  EmptyState,
  SectionHeading,
  SpecialistScore,
} from "@summonstats/ui";
import Link from "next/link";

import type { Locale } from "@summonstats/contracts";
import {
  BackLink,
  ChampionAsset,
  Limitations,
  MatchRows,
  MetricGrid,
  SpecialistTable,
} from "@web/features/shared/PublicComponents";
import {
  formatConfidence,
  formatRole,
  getPublicCopy,
} from "@web/localization/public-copy";
import type {
  ChampionViewModel,
  SpecialistProfileViewModel,
  SpecialistRowViewModel,
} from "@web/view-models/public";

export function SpecialistBoardPage({
  locale,
  specialists,
  base = "",
  filterChampions = [],
  filters,
}: {
  locale: Locale;
  specialists: readonly SpecialistRowViewModel[];
  base?: string;
  filterChampions?: readonly ChampionViewModel[];
  filters?: { championId?: number; role?: string; platform?: string };
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <header className="ss-index-hero">
        <p className="eyebrow accent">SPECIALIST INDEX · V1</p>
        <h1>{copy.specialists.boardTitle}</h1>
        <p>{copy.specialists.boardCopy}</p>
      </header>
      {base ? (
        <form className="ss-specialist-filters" method="get">
          <label>
            {locale === "tr" ? "Şampiyon" : "Champion"}
            <select name="championId" defaultValue={filters?.championId ?? ""}>
              <option value="">{locale === "tr" ? "Tümü" : "All"}</option>
              {filterChampions.map((champion) => (
                <option value={champion.id} key={champion.id}>
                  {champion.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {locale === "tr" ? "Rol" : "Role"}
            <select name="role" defaultValue={filters?.role ?? ""}>
              <option value="">{locale === "tr" ? "Tümü" : "All"}</option>
              {(
                [
                  ["TOP", "Top"],
                  ["JUNGLE", "Jungle"],
                  ["MIDDLE", "Middle"],
                  ["BOTTOM", "Bottom"],
                  ["UTILITY", "Support"],
                ] as const
              ).map(([value, label]) => (
                <option value={value} key={value}>
                  {formatRole(locale, value === "UTILITY" ? "support" : label)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {locale === "tr" ? "Platform" : "Platform"}
            <select name="platform" defaultValue={filters?.platform ?? ""}>
              <option value="">{locale === "tr" ? "Tümü" : "All"}</option>
              {[
                ["EUW1", "EUW"],
                ["KR", "KR"],
                ["TR1", "TR"],
                ["NA1", "NA"],
              ].map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="ss-button ss-button--primary" type="submit">
            {locale === "tr" ? "Filtrele" : "Apply filters"}
          </button>
          <Link className="ss-button" href={`${base}/${locale}/specialists`}>
            {locale === "tr" ? "Temizle" : "Clear"}
          </Link>
        </form>
      ) : (
        <div className="ss-filter-row" role="note">
          <span>
            {locale === "tr" ? "İşlevsel filtreler" : "Contracted filters"}:
            {locale === "tr"
              ? "şampiyon · rol · platform"
              : "champion · role · platform"}
          </span>
          <span>
            {locale === "tr" ? "Sıralama" : "Order"}: specialist score
          </span>
        </div>
      )}
      {specialists.length ? (
        <SpecialistTable
          specialists={specialists}
          locale={locale}
          base={base}
        />
      ) : (
        <EmptyState
          title={
            locale === "tr"
              ? "Henüz uzmanlık projeksiyonu yok"
              : "No specialist projections yet"
          }
          description={
            locale === "tr"
              ? "Worker yeterli uygun maçı işledikten sonra liste burada oluşur."
              : "The board will appear after the worker processes enough eligible matches."
          }
        />
      )}
      <div className="score-method-strip">
        <strong>Specialist Score v1</strong>
        <span>
          {locale === "tr" ? "%35 şampiyon payı" : "35% champion share"}
        </span>
        <span>
          {locale === "tr"
            ? "%25 düzeltilmiş galibiyet yüzdeliği"
            : "25% adjusted win-rate percentile"}
        </span>
        <span>{locale === "tr" ? "%20 derinlik" : "20% depth"}</span>
        <span>{locale === "tr" ? "%10 rol tutarlılığı" : "10% role"}</span>
        <span>{locale === "tr" ? "%10 aktivite" : "10% activity"}</span>
        <small>
          {locale === "tr" ? "Derece/LP hariçtir" : "Rank/LP excluded"}
        </small>
      </div>
    </main>
  );
}

export function SpecialistProfilePage({
  locale,
  viewModel,
  base = "",
}: {
  locale: Locale;
  viewModel: SpecialistProfileViewModel;
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={`${base}/${locale}/specialists`}>
        {copy.specialists.boardTitle}
      </BackLink>
      <section className="ss-profile-hero">
        <div className="ss-profile-identity">
          <ChampionAsset champion={viewModel.champion} size="large" />
          <div>
            <div className="ss-profile-meta">
              <span>{viewModel.platform}</span>
              <span>{viewModel.category}</span>
              <ConfidenceBadge
                level={viewModel.confidence}
                label={formatConfidence(locale, viewModel.confidence)}
              />
            </div>
            <h1>{viewModel.riotId}</h1>
            <p>
              {viewModel.champion.name} · {formatRole(locale, viewModel.role)}
            </p>
          </div>
        </div>
        <SpecialistScore
          score={viewModel.score}
          label={locale === "tr" ? "uzmanlık" : "specialist"}
        />
      </section>
      <p className="ss-score-boundary">{copy.specialists.scoreNotice}</p>
      <MetricGrid metrics={viewModel.metrics} locale={locale} />
      <section className="ss-public-section">
        <CapabilityGate
          title={copy.specialists.breakdownGate}
          description={
            locale === "tr"
              ? "Genel metodoloji ağırlıkları açıklanabilir; oyuncuya özel bileşen değerleri uydurulmaz."
              : "General methodology weights may be explained; player-specific component values are never invented."
          }
          safeCode="specialist_breakdown_uncontracted"
        />
      </section>
      <section className="ss-public-section">
        <SectionHeading
          eyebrow="RECENT SAMPLE"
          title={
            locale === "tr" ? "Son şampiyon maçları" : "Recent champion matches"
          }
        />
        {viewModel.recentMatches.length ? (
          <MatchRows
            matches={viewModel.recentMatches}
            locale={locale}
            base={base}
          />
        ) : (
          <EmptyState
            title={
              locale === "tr"
                ? "Gösterilebilir yakın maç yok"
                : "No displayable recent matches"
            }
          />
        )}
      </section>
      <Limitations
        title={copy.common.limitations}
        items={viewModel.limitations}
      />
    </main>
  );
}
