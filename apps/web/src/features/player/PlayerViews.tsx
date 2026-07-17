import {
  ConfidenceBadge,
  EmptyState,
  FreshnessIndicator,
  GameAsset,
  RefreshProgress,
  SectionHeading,
  SpecialistScore,
} from "@summonstats/ui";
import { gameAssetFallback } from "@summonstats/static-data";
import { Clock3, RefreshCw } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@summonstats/contracts";
import { SavePlayerAction } from "@web/features/account/SavePublicItemAction";
import {
  BackLink,
  ChampionAsset,
  Limitations,
  MatchRows,
  MetricGrid,
  UnsupportedSection,
} from "@web/features/shared/PublicComponents";
import { formatConfidence, getPublicCopy } from "@web/localization/public-copy";
import type {
  MatchHistoryViewModel,
  PlayerProfileViewModel,
} from "@web/view-models/public";

export function PlayerProfileView({
  locale,
  viewModel,
  refreshAction,
}: {
  locale: Locale;
  viewModel: PlayerProfileViewModel;
  refreshAction?: (formData: FormData) => Promise<void>;
}) {
  const copy = getPublicCopy(locale);
  const base =
    viewModel.disclosure.mode === "local_development" ? "/local" : "";
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={`${base}/${locale}`}>{copy.common.overview}</BackLink>
      {viewModel.freshness === "refreshing" ? (
        <RefreshProgress
          title={
            locale === "tr"
              ? "Profil yenileniyor"
              : "Profile refresh in progress"
          }
        />
      ) : null}
      <section className="ss-profile-hero">
        <div className="ss-profile-identity">
          {viewModel.profileIcon ? (
            <GameAsset
              asset={viewModel.profileIcon}
              fallback={{ ...gameAssetFallback, alt: viewModel.riotId }}
              className="ss-champion-asset ss-champion-asset--large ss-profile-icon"
            />
          ) : (
            <ChampionAsset champion={viewModel.champion} size="large" />
          )}
          <div>
            <div className="ss-profile-meta">
              <span>{viewModel.platform}</span>
              <span>
                {locale === "tr" ? "Seviye" : "Level"} {viewModel.level}
              </span>
              <span>
                <Clock3 size={13} />
                {copy.common.updated} {viewModel.updatedLabel}
              </span>
            </div>
            <h1>{viewModel.riotId}</h1>
            <p>
              {viewModel.rank ?? (locale === "tr" ? "Derecesiz" : "Unranked")}
              {viewModel.rankRecord ? ` · ${viewModel.rankRecord}` : ""}
            </p>
          </div>
        </div>
        <div className="ss-profile-actions">
          <SavePlayerAction locale={locale} playerId={viewModel.playerId} />
          {refreshAction ? (
            <form action={refreshAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="platform" value={viewModel.platform} />
              <input type="hidden" name="gameName" value={viewModel.gameName} />
              <input type="hidden" name="tagLine" value={viewModel.tagLine} />
              <button className="ss-button" type="submit">
                <RefreshCw size={16} />
                {locale === "tr"
                  ? "Riot API ile yenile"
                  : "Refresh from Riot API"}
              </button>
            </form>
          ) : (
            <button
              className="ss-button"
              type="button"
              disabled
              title={
                locale === "tr"
                  ? "Demo modunda yenileme kapalı"
                  : "Refresh is disabled in demo mode"
              }
            >
              <RefreshCw size={16} />
              {locale === "tr"
                ? "Demo yenilemesi kapalı"
                : "Demo refresh disabled"}
            </button>
          )}
        </div>
      </section>

      {viewModel.specialist ? (
        <section className="ss-profile-score">
          <SpecialistScore
            score={viewModel.specialist.score}
            label={locale === "tr" ? "uzmanlık" : "specialist"}
          />
          <div>
            <p className="eyebrow accent">
              SPECIALIST SCORE · {viewModel.specialist.method}
            </p>
            <h2>{viewModel.specialist.category}</h2>
            <p>{copy.player.scoreNotice}</p>
            <div className="ss-inline-meta">
              <ConfidenceBadge
                level={viewModel.specialist.confidence}
                label={formatConfidence(
                  locale,
                  viewModel.specialist.confidence,
                )}
              />
              <span>
                {viewModel.specialist.sample}{" "}
                {locale === "tr" ? "maç" : "matches"}
              </span>
              <span>{viewModel.disclosure.label}</span>
            </div>
          </div>
        </section>
      ) : (
        <section className="ss-public-section">
          <UnsupportedSection
            title={
              locale === "tr"
                ? "Uzmanlık skoru henüz üretilmedi"
                : "Specialist Score is not available yet"
            }
            description={
              locale === "tr"
                ? "Yerel veri görünümü frontend içinde skor hesaplamaz."
                : "The local-data surface does not calculate a score in the frontend."
            }
            safeCode="specialist_projection_unavailable"
          />
        </section>
      )}

      <MetricGrid metrics={viewModel.metrics} locale={locale} />

      <section className="ss-public-section">
        <SectionHeading
          eyebrow="RANKED SOLO/DUO · QUEUE 420"
          title={copy.player.recentMatches}
          action={
            <Link
              className="text-link"
              href={`${base}/${locale}/player/${viewModel.playerId}/matches`}
            >
              {copy.player.history}
            </Link>
          }
        />
        {viewModel.matches.length ? (
          <MatchRows
            matches={viewModel.matches.slice(0, 5)}
            locale={locale}
            base={base}
          />
        ) : (
          <EmptyState
            title={
              locale === "tr"
                ? "Uygun dereceli maç bulunamadı"
                : "No eligible ranked matches found"
            }
          />
        )}
      </section>

      <section className="ss-public-section">
        <UnsupportedSection
          title={copy.player.unsupportedTitle}
          description={copy.player.unsupportedCopy}
          safeCode="player_extended_analytics_uncontracted"
        />
      </section>
      <Limitations
        title={copy.common.limitations}
        items={viewModel.limitations}
      />
    </main>
  );
}

export function MatchHistoryView({
  locale,
  viewModel,
  base = "",
}: {
  locale: Locale;
  viewModel: MatchHistoryViewModel;
  base?: "" | "/local";
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={`${base}/${locale}/player/${viewModel.playerId}`}>
        {viewModel.riotId}
      </BackLink>
      <header className="ss-index-hero">
        <p className="eyebrow accent">RANKED SOLO/DUO · QUEUE 420</p>
        <h1>{copy.player.recentMatches}</h1>
        <p>{viewModel.riotId}</p>
        <FreshnessIndicator
          freshness={viewModel.responseState}
          label={
            viewModel.responseState === "fresh"
              ? locale === "tr"
                ? "Güncel"
                : "Fresh"
              : viewModel.responseState === "stale"
                ? locale === "tr"
                  ? "Eski veri"
                  : "Stale"
                : locale === "tr"
                  ? "Yenileniyor"
                  : "Refreshing"
          }
        />
      </header>
      <nav
        className="ss-filter-row"
        aria-label={locale === "tr" ? "Maç sayısı" : "Match count"}
      >
        {[10, 20, 50].map((count) => (
          <Link
            aria-current={viewModel.count === count ? "page" : undefined}
            href={`${base}/${locale}/player/${viewModel.playerId}/matches?count=${count}`}
            key={count}
          >
            {count}
          </Link>
        ))}
      </nav>
      {viewModel.matches.length ? (
        <MatchRows matches={viewModel.matches} locale={locale} base={base} />
      ) : (
        <EmptyState
          title={
            locale === "tr"
              ? "Uygun dereceli maç bulunamadı"
              : "No eligible ranked matches found"
          }
          description={
            locale === "tr"
              ? "Bu sayfada queue 420 için gösterilebilir maç yok."
              : "This page has no displayable queue-420 matches."
          }
        />
      )}
      {viewModel.nextCursor ? (
        <Link
          className="ss-button"
          href={`${base}/${locale}/player/${viewModel.playerId}/matches?count=${viewModel.count}&cursor=${encodeURIComponent(viewModel.nextCursor)}`}
        >
          {locale === "tr" ? "Sonraki sayfa" : "Next page"}
        </Link>
      ) : null}
      <Limitations
        title={copy.common.limitations}
        items={viewModel.limitations}
      />
    </main>
  );
}
