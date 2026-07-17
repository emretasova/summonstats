import { CapabilityGate, EmptyState, SectionHeading } from "@summonstats/ui";
import Link from "next/link";

import type { Locale } from "@summonstats/contracts";
import { DEMO_DATA_DRAGON_VERSION } from "@web/data/static/champions";
import { ChampionDirectory } from "./ChampionDirectory";
import {
  BackLink,
  ChampionAsset,
  Limitations,
  MetricGrid,
} from "@web/features/shared/PublicComponents";
import { getPublicCopy } from "@web/localization/public-copy";
import type {
  ChampionRoleViewModel,
  ChampionViewModel,
} from "@web/view-models/public";

export function ChampionDirectoryPage({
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
        <p className="eyebrow accent">
          DATA DRAGON · {DEMO_DATA_DRAGON_VERSION}
        </p>
        <h1>{copy.champions.directoryTitle}</h1>
        <p>{copy.champions.directoryCopy}</p>
      </header>
      <ChampionDirectory locale={locale} champions={champions} base={base} />
      <Limitations
        title={copy.common.limitations}
        items={[
          base
            ? locale === "tr"
              ? "Dizin sabitlenmiş ve izinli Data Dragon manifestini kullanır."
              : "The directory uses a pinned, allowlisted Data Dragon manifest."
            : locale === "tr"
              ? "Dizin demo için sınırlı bir izinli manifest kullanır."
              : "The directory uses a limited allowlisted manifest for the demo.",
        ]}
      />
    </main>
  );
}

export function ChampionRolePage({
  locale,
  viewModel,
  base = "",
}: {
  locale: Locale;
  viewModel: ChampionRoleViewModel;
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={`${base}/${locale}/champions`}>
        {copy.champions.directoryTitle}
      </BackLink>
      <section className="ss-champion-role-hero">
        <ChampionAsset champion={viewModel.champion} splash />
        <div>
          <p className="eyebrow accent">
            CHAMPION INTELLIGENCE · {viewModel.role}
          </p>
          <h1>{viewModel.champion.name}</h1>
          <p>
            {copy.champions.metrics} · {viewModel.responseState}
          </p>
        </div>
      </section>
      <section className="ss-public-section">
        <SectionHeading
          eyebrow={`${viewModel.role} · ${viewModel.cohortLabel}`}
          title={copy.champions.metrics}
        />
        {viewModel.metrics.length ? (
          <MetricGrid metrics={viewModel.metrics} locale={locale} />
        ) : (
          <EmptyState
            title={
              locale === "tr" ? "Yetersiz örneklem" : "Insufficient sample"
            }
            description={
              locale === "tr"
                ? "Bu champion-role kohortu yayın eşiğine ulaşmadı."
                : "This champion-role cohort has not reached the publication threshold."
            }
          />
        )}
      </section>
      <section className="ss-public-section">
        <SectionHeading
          eyebrow="MATCHUPS"
          title={
            locale === "tr" ? "Desteklenen eşleşmeler" : "Supported matchups"
          }
        />
        {viewModel.matchupLinks.length ? (
          <div className="ss-link-grid">
            {viewModel.matchupLinks.map((link) => (
              <Link href={link.href} key={link.href}>
                <ChampionAsset champion={link.opponent} size="medium" />
                <span>
                  <strong>
                    {viewModel.champion.name} vs {link.opponent.name}
                  </strong>
                  <small>{viewModel.role}</small>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title={copy.common.unavailable} />
        )}
      </section>
      <section className="ss-public-section">
        <CapabilityGate
          title={copy.champions.buildGate}
          description={
            locale === "tr"
              ? "Bu sayfa matchup build verisini champion geneline genişletmez."
              : "This page does not generalize matchup build data into champion-wide advice."
          }
          safeCode="champion_builds_uncontracted"
        />
      </section>
      <Limitations
        title={copy.common.limitations}
        items={viewModel.limitations}
      />
    </main>
  );
}

export function ChampionRoleChooser({
  locale,
  champion,
  base = "",
}: {
  locale: Locale;
  champion: ChampionViewModel;
  base?: string;
}) {
  const copy = getPublicCopy(locale);
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={`${base}/${locale}/champions`}>
        {copy.champions.directoryTitle}
      </BackLink>
      <header className="ss-index-hero">
        <ChampionAsset champion={champion} size="large" />
        <h1>{champion.name}</h1>
        <p>{copy.champions.chooseRole}</p>
      </header>
      <div className="ss-role-grid">
        {champion.roles.map((role) => (
          <Link
            className="ss-button ss-button--primary"
            href={`${base}/${locale}/champions/${champion.slug}/${role}`}
            key={role}
          >
            {role}
          </Link>
        ))}
      </div>
    </main>
  );
}
