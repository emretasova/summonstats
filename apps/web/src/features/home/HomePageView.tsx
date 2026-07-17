import {
  AtmosphereMedia,
  FloatLayer,
  MarketingSceneLayout,
  Reveal,
  SectionHeading,
  SpecialistScore,
} from "@summonstats/ui";
import {
  ArrowRight,
  BookOpenCheck,
  ChartNoAxesCombined,
  Crosshair,
  Database,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import type { Locale } from "@summonstats/contracts";
import { DemoPlayerSearch } from "@web/features/search/DemoPlayerSearch";
import {
  ChampionAsset,
  MetricGrid,
  SpecialistTable,
} from "@web/features/shared/PublicComponents";
import { getPublicCopy } from "@web/localization/public-copy";
import type { HomePageViewModel } from "@web/view-models/public";

const atmospherePoster = {
  url: "/atmosphere/background-landing.poster.review.svg",
  width: 1920,
  height: 1080,
  alt: "",
  rightsReview: "review_only" as const,
};

export function HomePageView({
  locale,
  viewModel,
}: {
  locale: Locale;
  viewModel: HomePageViewModel;
}) {
  const copy = getPublicCopy(locale);
  const player = viewModel.featuredPlayer;
  return (
    <main className="ss-home">
      <section className="ss-home-hero">
        <AtmosphereMedia
          kind="image"
          poster={atmospherePoster}
          focalPoint="70% 42%"
        />
        <MarketingSceneLayout className="page-width ss-home-hero__layout">
          <Reveal>
            <div className="ss-home-hero__copy">
              <p className="eyebrow accent">{copy.home.eyebrow}</p>
              <h1>{copy.home.title}</h1>
              <p>{copy.home.description}</p>
              <DemoPlayerSearch locale={locale} />
              <div className="ss-home-proof">
                <ShieldCheck size={17} aria-hidden="true" />
                {copy.home.proof}
              </div>
            </div>
          </Reveal>
          <FloatLayer>
            <aside
              className="ss-home-inspector"
              aria-label={
                locale === "tr"
                  ? "Örnek oyuncu analizi"
                  : "Example player analysis"
              }
            >
              <header>
                <div>
                  <ChampionAsset champion={player.champion} size="large" />
                  <span>
                    <small>{viewModel.disclosure.label}</small>
                    <strong>{player.riotId}</strong>
                    <em>
                      {player.rank} · {player.platform}
                    </em>
                  </span>
                </div>
                <SpecialistScore
                  score={player.score}
                  label={locale === "tr" ? "uzmanlık" : "specialist"}
                />
              </header>
              <MetricGrid metrics={player.metrics} locale={locale} />
              <footer>
                <span>Riot fact</span>
                <span>SummonStats calculation</span>
                <span>{player.confidence} confidence</span>
              </footer>
            </aside>
          </FloatLayer>
        </MarketingSceneLayout>
      </section>

      <section className="ss-home-trust">
        <div className="page-width">
          {[
            [Database, locale === "tr" ? "Kaynak etiketli" : "Source-aware"],
            [
              ChartNoAxesCombined,
              locale === "tr" ? "Örneklem görünür" : "Sample-visible",
            ],
            [BookOpenCheck, locale === "tr" ? "Açıklanabilir" : "Explainable"],
            [Crosshair, locale === "tr" ? "Rol bazlı" : "Role-specific"],
          ].map(([Icon, label]) => {
            const TrustIcon = Icon as typeof Database;
            return (
              <span key={String(label)}>
                <TrustIcon size={18} aria-hidden="true" />
                <strong>{String(label)}</strong>
              </span>
            );
          })}
        </div>
      </section>

      <section className="page-width ss-home-pillars">
        <SectionHeading
          eyebrow="SUMMONSTATS"
          title={copy.home.trustTitle}
          description={copy.home.trustCopy}
        />
        <div>
          {copy.home.pillars.map((title, index) => (
            <article key={title}>
              <span>0{index + 1}</span>
              <h2>{title}</h2>
              <p>{copy.home.pillarCopy[index]}</p>
              <Link
                href={
                  index === 0
                    ? `/${locale}/player/atlas-7`
                    : index === 1
                      ? `/${locale}/matchups`
                      : `/${locale}/specialists`
                }
              >
                {copy.common.viewAll}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="page-width ss-home-specialists">
        <SectionHeading
          eyebrow="SPECIALIST INDEX · V1"
          title={
            locale === "tr"
              ? "Gözlemlenebilir uzmanlık"
              : "Observable specialization"
          }
          description={copy.specialists.boardCopy}
          action={
            <Link className="text-link" href={`/${locale}/specialists`}>
              {copy.common.viewAll}
              <ArrowRight size={16} />
            </Link>
          }
        />
        <SpecialistTable
          specialists={viewModel.featuredSpecialists}
          locale={locale}
          compact
        />
      </section>

      <section className="page-width ss-home-final-search">
        <div>
          <p className="eyebrow accent">RIOT ID + REGION</p>
          <h2>{copy.home.finalTitle}</h2>
        </div>
        <DemoPlayerSearch locale={locale} compact />
      </section>
    </main>
  );
}
