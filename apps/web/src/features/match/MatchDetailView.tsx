import {
  CapabilityGate,
  ConfidenceBadge,
  SectionHeading,
} from "@summonstats/ui";
import { CheckCircle2, Clock3, TriangleAlert } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@summonstats/contracts";
import {
  BackLink,
  ChampionAsset,
  GameIcon,
  GameIconRow,
  Limitations,
} from "@web/features/shared/PublicComponents";
import {
  formatConfidence,
  formatRole,
  getPublicCopy,
} from "@web/localization/public-copy";
import type { MatchDetailViewModel } from "@web/view-models/public";

export function MatchDetailView({
  locale,
  viewModel,
  base = "",
}: {
  locale: Locale;
  viewModel: MatchDetailViewModel;
  base?: "" | "/local";
}) {
  const copy = getPublicCopy(locale);
  const focused = viewModel.focusedParticipant;
  const backHref = viewModel.focusedPlayerId
    ? `${base}/${locale}/player/${viewModel.focusedPlayerId}`
    : `${base}/${locale}`;
  const focusedRoleSlug =
    focused.role.trim().toLowerCase() === "utility"
      ? "support"
      : focused.role.trim().toLowerCase();
  return (
    <main className="page-width inner-page ss-public-page">
      <BackLink href={backHref}>
        {viewModel.focusedPlayerId
          ? locale === "tr"
            ? "Oyuncu profili"
            : "Player profile"
          : locale === "tr"
            ? "Arama"
            : "Search"}
      </BackLink>
      <section className="ss-match-hero">
        <div data-result={viewModel.result}>
          <strong>
            {viewModel.result === "win"
              ? locale === "tr"
                ? "GALİBİYET"
                : "VICTORY"
              : locale === "tr"
                ? "MAĞLUBİYET"
                : "DEFEAT"}
          </strong>
          <span>{viewModel.duration}</span>
        </div>
        <ChampionAsset champion={focused.champion} size="large" />
        <div>
          <p className="eyebrow accent">
            {focused.champion.name} · {formatRole(locale, focused.role)}
          </p>
          <h1>{focused.kda}</h1>
          <p>
            {focused.creepScore} CS · {focused.gold}{" "}
            {locale === "tr" ? "altın" : "gold"}
          </p>
        </div>
        <dl>
          <div>
            <dt>{copy.common.patch}</dt>
            <dd>{viewModel.patch}</dd>
          </div>
          <div>
            <dt>Data Dragon</dt>
            <dd>{viewModel.dataDragonVersion}</dd>
          </div>
          <div>
            <dt>{copy.common.region}</dt>
            <dd>{viewModel.platform}</dd>
          </div>
        </dl>
      </section>

      <section className="ss-public-section">
        <SectionHeading
          eyebrow="MATCH-V5 · NORMALIZED"
          title={copy.match.teams}
        />
        <div className="ss-team-grid">
          {[100, 200].map((teamId) => (
            <article key={teamId} data-team={teamId}>
              <h2>
                {teamId === 100
                  ? locale === "tr"
                    ? "Mavi takım"
                    : "Blue team"
                  : locale === "tr"
                    ? "Kırmızı takım"
                    : "Red team"}
              </h2>
              {viewModel.teams
                .filter((participant) => participant.teamId === teamId)
                .map((participant) => (
                  <div key={participant.participantId}>
                    <ChampionAsset
                      champion={participant.champion}
                      size="small"
                    />
                    <span>
                      <strong>{participant.champion.name}</strong>
                      <small>{formatRole(locale, participant.role)}</small>
                    </span>
                    <span>
                      <strong>{participant.kda}</strong>
                      <small>K / D / A</small>
                    </span>
                    <span>
                      <strong>{participant.creepScore}</strong>
                      <small>CS</small>
                    </span>
                    <GameIconRow
                      icons={participant.items.slice(0, 6)}
                      label={
                        locale === "tr"
                          ? `${participant.champion.name} eşyaları`
                          : `${participant.champion.name} items`
                      }
                    />
                  </div>
                ))}
            </article>
          ))}
        </div>
      </section>

      <section className="ss-public-section ss-match-observed-grid">
        <article>
          <h2>{copy.match.build}</h2>
          {focused.purchases.length ? (
            focused.purchases.map((purchase, index) => (
              <div key={`${purchase.time}:${purchase.item.id}:${index}`}>
                <time>{purchase.time}</time>
                <GameIcon icon={purchase.item} />
                <strong>{purchase.item.name}</strong>
              </div>
            ))
          ) : (
            <p>{copy.common.unavailable}</p>
          )}
        </article>
        <article>
          <h2>{copy.match.runes}</h2>
          <GameIconRow
            icons={focused.perks}
            label={locale === "tr" ? "Gözlemlenen rünler" : "Observed runes"}
          />
          <p>
            {locale === "tr"
              ? "Rün kimlikleri gözlemlenen maç payload’ından gelir."
              : "Perk identifiers come from the observed match payload."}
          </p>
        </article>
      </section>

      <section className="ss-public-section">
        <SectionHeading
          eyebrow="EVIDENCE FIRST"
          title={copy.match.findings}
          description={
            locale === "tr"
              ? "Kurallar normalize gerçekleri değerlendirir; AI hesaplama yapmaz."
              : "Rules evaluate normalized facts; AI does not calculate them."
          }
        />
        <div className="ss-finding-list">
          {viewModel.findings.map((finding) => (
            <article key={finding.id} data-severity={finding.severity}>
              <div>
                {finding.severity === "positive" ? (
                  <CheckCircle2 />
                ) : (
                  <TriangleAlert />
                )}
              </div>
              <div>
                <header>
                  <span>
                    <Clock3 size={12} />
                    {finding.time}
                  </span>
                  <ConfidenceBadge
                    level={finding.confidence}
                    label={formatConfidence(locale, finding.confidence)}
                  />
                </header>
                <h3>{finding.title}</h3>
                <p>{finding.summary}</p>
                <section>
                  <strong>{copy.match.evidence}</strong>
                  <ul>
                    {finding.evidence.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
                <code>{finding.ruleVersion}</code>
                <Limitations
                  title={copy.common.limitations}
                  items={finding.limitations}
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="ss-public-section">
        <CapabilityGate
          title={copy.match.timelineGate}
          description={
            locale === "tr"
              ? "Frontend olay dizisi uydurmaz; ilgili sözleşme eklenene kadar bu alan kapalıdır."
              : "The frontend does not invent an event stream; this area remains gated until contracted."
          }
          safeCode="full_timeline_uncontracted"
        />
      </section>
      <section className="ss-public-section">
        <SectionHeading
          eyebrow="SAFE NAVIGATION"
          title={locale === "tr" ? "İlgili analizler" : "Related analysis"}
        />
        <nav
          className="ss-related-links"
          aria-label={
            locale === "tr" ? "İlgili analiz bağlantıları" : "Related analysis"
          }
        >
          {viewModel.focusedPlayerId ? (
            <Link
              href={`${base}/${locale}/player/${viewModel.focusedPlayerId}`}
            >
              {locale === "tr" ? "Oyuncu profili" : "Player profile"}
            </Link>
          ) : null}
          <Link
            href={`${base}/${locale}/champions/${focused.champion.slug}/${focusedRoleSlug}`}
          >
            {focused.champion.name} · {formatRole(locale, focused.role)}
          </Link>
        </nav>
      </section>
      <Limitations
        title={copy.common.limitations}
        items={viewModel.limitations}
      />
    </main>
  );
}
