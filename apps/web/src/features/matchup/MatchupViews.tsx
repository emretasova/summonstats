import { EmptyState, SectionHeading } from "@summonstats/ui";

import type { Locale } from "@summonstats/contracts";
import { SaveMatchupAction } from "@web/features/account/SavePublicItemAction";
import {
  BackLink,
  ChampionAsset,
  GameIconRow,
  Limitations,
  MetricGrid,
} from "@web/features/shared/PublicComponents";
import { formatRole, getPublicCopy } from "@web/localization/public-copy";
import type {
  ChampionViewModel,
  MatchupViewModel,
} from "@web/view-models/public";
import { MatchupFinder } from "./MatchupFinder";

export function MatchupFinderPage({
  locale,
  champions,
  base = "",
}: {
  locale: Locale;
  champions: readonly ChampionViewModel[];
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <header className="ss-index-hero">
        <p className="eyebrow accent">ROLE-SPECIFIC COHORTS</p>
        <h1>{copy.matchups.finderTitle}</h1>
        <p>{copy.matchups.finderCopy}</p>
      </header>
      <MatchupFinder locale={locale} champions={champions} base={base} />
    </main>
  );
}

export function MatchupDetailPage({
  locale,
  viewModel,
  base = "",
}: {
  locale: Locale;
  viewModel: MatchupViewModel;
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={`${base}/${locale}/matchups`}>
        {copy.matchups.finderTitle}
      </BackLink>
      <section className="ss-versus-hero">
        <div>
          <ChampionAsset champion={viewModel.champion} size="large" />
          <span>{locale === "tr" ? "SEÇİLEN" : "PLAYING"}</span>
          <h2>{viewModel.champion.name}</h2>
        </div>
        <div>
          <h1>
            <span className="sr-only">
              {locale === "tr"
                ? `${viewModel.champion.name} ile ${viewModel.opponent.name} eşleşmesi`
                : `${viewModel.champion.name} versus ${viewModel.opponent.name}`}
            </span>
            <span aria-hidden="true">VS</span>
          </h1>
          <span>{formatRole(locale, viewModel.role)}</span>
        </div>
        <div>
          <ChampionAsset champion={viewModel.opponent} size="large" />
          <span>{locale === "tr" ? "RAKİP" : "INTO"}</span>
          <h2>{viewModel.opponent.name}</h2>
        </div>
      </section>
      <div className="ss-public-page-actions">
        <SaveMatchupAction
          locale={locale}
          championId={viewModel.champion.id}
          opponentChampionId={viewModel.opponent.id}
          role={viewModel.role}
        />
      </div>
      {viewModel.metrics.length ? (
        <MetricGrid metrics={viewModel.metrics} locale={locale} />
      ) : (
        <EmptyState
          title={locale === "tr" ? "Yetersiz örneklem" : "Insufficient sample"}
          description={
            locale === "tr"
              ? "Bu eşleşme kohortu yayın eşiğine ulaşmadı."
              : "This matchup cohort has not reached the publication threshold."
          }
        />
      )}
      <section className="ss-public-section">
        <SectionHeading
          eyebrow="OBSERVED COHORTS"
          title={copy.matchups.statistics}
          description={copy.matchups.causalNotice}
        />
        {viewModel.buildPaths.length || viewModel.runePages.length ? (
          <div className="ss-observation-grid">
            {viewModel.buildPaths.map((path) => (
              <article key={path.items.map((item) => item.id).join(":")}>
                <h2>{locale === "tr" ? "Satın alma yolu" : "Purchase path"}</h2>
                <GameIconRow
                  icons={path.items}
                  label={locale === "tr" ? "Satın alma yolu" : "Purchase path"}
                />
                <p>{path.items.map((item) => item.name).join(" → ")}</p>
                <dl>
                  <div>
                    <dt>{copy.common.sample}</dt>
                    <dd>{path.sample}</dd>
                  </div>
                  <div>
                    <dt>{locale === "tr" ? "Gözlenen WR" : "Observed WR"}</dt>
                    <dd>{path.observed}</dd>
                  </div>
                </dl>
                <small>{path.limitation}</small>
              </article>
            ))}
            {viewModel.runePages.map((page) => (
              <article key={page.perks.map((perk) => perk.id).join(":")}>
                <h2>{locale === "tr" ? "Rün sayfası" : "Rune page"}</h2>
                <GameIconRow
                  icons={page.perks}
                  label={locale === "tr" ? "Rün sayfası" : "Rune page"}
                />
                <p>{page.perks.map((perk) => perk.name).join(" · ")}</p>
                <dl>
                  <div>
                    <dt>{copy.common.sample}</dt>
                    <dd>{page.sample}</dd>
                  </div>
                  <div>
                    <dt>{locale === "tr" ? "Gözlenen WR" : "Observed WR"}</dt>
                    <dd>{page.observed}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title={copy.common.unavailable}
            description={
              locale === "tr"
                ? "Stratifiye build ve rün gözlemleri henüz üretilmedi."
                : "Stratified build and rune observations have not been generated yet."
            }
          />
        )}
      </section>
      <section
        className="ss-public-section"
        aria-labelledby="editorial-heading"
      >
        <SectionHeading
          eyebrow="SEPARATE SOURCE"
          title={copy.matchups.editorial}
        />
        <EmptyState
          title={copy.matchups.editorialEmpty}
          description={
            locale === "tr"
              ? "İncelenmiş provenance sözleşmesi eklenene kadar editoryal içerik gösterilmez."
              : "Editorial content remains empty until reviewed provenance is contracted."
          }
        />
      </section>
      <Limitations
        title={copy.common.limitations}
        items={viewModel.limitations}
      />
    </main>
  );
}
