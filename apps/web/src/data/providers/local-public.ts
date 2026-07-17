import "server-only";

import {
  gameAssetFallback,
  itemIconDescriptor,
  profileIconDescriptor,
  runeIconDescriptor,
  type StaticDataLocale,
} from "@summonstats/static-data";

import type {
  Locale,
  MatchSummary,
  PublicMetricEnvelope,
  SpecialistBoard,
} from "@summonstats/contracts";
import {
  getLocalChampionRole,
  getLocalMatch,
  getLocalMatchup,
  getLocalPlayer,
  getLocalPlayerMatches,
  getLocalSpecialist,
  getLocalSpecialists,
  LocalRiotApiError,
  type LocalPublicRole,
  type LocalSpecialistFilters,
} from "@/lib/local-riot-data";
import {
  championIcon,
  championSplash,
  championDirectory,
  DEMO_DATA_DRAGON_VERSION,
  resolveChampion,
} from "@web/data/static/champions";
import { loadDataDragonCatalog } from "@web/data/static/data-dragon-catalog";
import {
  findDataDragonChampionBySlug,
  type DataDragonCatalog,
} from "@web/data/static/data-dragon-catalog-core";
import { selectFocusedParticipant } from "@web/data/state-mapping/match-focus";
import type {
  ChampionRoleViewModel,
  ChampionViewModel,
  FindingViewModel,
  GameIconViewModel,
  MatchDetailViewModel,
  MatchHistoryViewModel,
  MatchRowViewModel,
  MatchupViewModel,
  ParticipantViewModel,
  PlayerProfileViewModel,
  SpecialistProfileViewModel,
  SpecialistRowViewModel,
} from "@web/view-models/public";

const LOCAL_CHAMPION_ROLES = [
  "top",
  "jungle",
  "middle",
  "bottom",
  "support",
] as const;

function localChampionIdBySlug(
  catalog: DataDragonCatalog | null,
  slug: string,
): number | null {
  return (
    (catalog ? findDataDragonChampionBySlug(catalog, slug)?.id : undefined) ??
    resolveChampion(slug)?.id ??
    null
  );
}

function championById(
  id: number,
  locale: Locale,
  version?: string,
  catalog?: DataDragonCatalog | null,
): ChampionViewModel {
  const curated = championDirectory.find((candidate) => candidate.id === id);
  const catalogEntry = catalog?.champions.get(id);
  if (!curated && !catalogEntry) {
    const name = `${locale === "tr" ? "Şampiyon" : "Champion"} ${id}`;
    return {
      id,
      slug: `champion-${id}`,
      name,
      roles: [],
      icon: { ...gameAssetFallback, alt: name },
      splash: { ...gameAssetFallback, alt: "" },
    };
  }
  const name = catalogEntry?.name ?? curated!.names[locale];
  const slug = curated?.slug ?? catalogEntry!.slug;
  const roles = curated?.roles ?? [];
  const compatibleEntry = {
    id,
    key: catalogEntry?.key ?? curated!.key,
    slug,
    names: { en: name, tr: name },
    roles,
  };
  return {
    id,
    slug,
    name,
    roles,
    icon: version
      ? championIcon(compatibleEntry, locale, version)
      : { ...gameAssetFallback, alt: name },
    splash: version
      ? championSplash(compatibleEntry, locale, version)
      : { ...gameAssetFallback, alt: "" },
  };
}

function staticLocale(locale: Locale): StaticDataLocale {
  return locale === "tr" ? "tr_TR" : "en_US";
}

function itemView(
  id: number,
  locale: Locale,
  version: string | undefined,
  catalog: DataDragonCatalog | null,
): GameIconViewModel {
  const name =
    catalog?.items.get(id)?.name ??
    `${locale === "tr" ? "Eşya" : "Item"} ${id}`;
  return {
    id,
    name,
    asset: version
      ? itemIconDescriptor({
          itemId: id,
          itemName: name,
          version,
          locale: staticLocale(locale),
        })
      : { ...gameAssetFallback, alt: name },
  };
}

function runeView(
  id: number,
  locale: Locale,
  version: string | undefined,
  catalog: DataDragonCatalog | null,
): GameIconViewModel {
  const entry = catalog?.runes.get(id);
  const name = entry?.name ?? `${locale === "tr" ? "Rün" : "Rune"} ${id}`;
  return {
    id,
    name,
    asset:
      version && entry
        ? runeIconDescriptor({
            imagePath: entry.imagePath,
            runeName: name,
            version,
            locale: staticLocale(locale),
          })
        : { ...gameAssetFallback, alt: name },
  };
}

function catalogFor(
  version: string | undefined,
  locale: Locale,
): Promise<DataDragonCatalog | null> {
  return version
    ? loadDataDragonCatalog(version, locale)
    : Promise.resolve(null);
}

async function catalogsForMatches(
  matches: readonly MatchSummary[],
  locale: Locale,
): Promise<ReadonlyMap<string, DataDragonCatalog | null>> {
  const versions = Array.from(
    new Set(
      matches
        .map((match) => match.dataDragonVersion)
        .filter((version): version is string => Boolean(version)),
    ),
  );
  const entries = await Promise.all(
    versions.map(
      async (version) => [version, await catalogFor(version, locale)] as const,
    ),
  );
  return new Map(entries);
}

function duration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function confidence(value: number): "high" | "medium" | "low" {
  return value >= 0.8 ? "high" : value >= 0.55 ? "medium" : "low";
}

function roleToContract(role: string): LocalPublicRole | null {
  const roles: Record<string, LocalPublicRole> = {
    top: "TOP",
    jungle: "JUNGLE",
    middle: "MIDDLE",
    bottom: "BOTTOM",
    support: "UTILITY",
  };
  return roles[role.trim().toLowerCase()] ?? null;
}

function cohortDetail(metric: PublicMetricEnvelope): string {
  const patches = metric.cohort.patchRange.join("–");
  const regions = metric.cohort.regions.join(", ") || "ALL";
  return `${metric.cohort.rankBand} · ${patches} · ${regions}`;
}

function metricView(
  label: string,
  metric: PublicMetricEnvelope,
  locale: Locale,
  format: "percent" | "number" = "number",
) {
  return {
    label,
    value:
      format === "percent"
        ? new Intl.NumberFormat(locale, {
            style: "percent",
            maximumFractionDigits: 1,
          }).format(metric.value)
        : new Intl.NumberFormat(locale, {
            maximumFractionDigits: 2,
          }).format(metric.value),
    detail: cohortDetail(metric),
    source: "derived" as const,
    sample: new Intl.NumberFormat(locale).format(metric.sampleSize),
    confidence: confidence(metric.confidence),
    method: metric.methodologyVersion,
  };
}

function cohortLabel(metric: PublicMetricEnvelope, locale: Locale): string {
  const patchRange = metric.cohort.patchRange.join("–");
  const regions = metric.cohort.regions.join("/");
  const parts = [metric.cohort.rankBand, patchRange, regions].filter(Boolean);
  return parts.length
    ? parts.join(" · ")
    : locale === "tr"
      ? "Gözlemlenen yerel kohort"
      : "Observed local cohort";
}

function matchRow(
  match: MatchSummary,
  locale: Locale,
  catalog: DataDragonCatalog | null,
  focusPlayerId?: string,
): MatchRowViewModel {
  return {
    id: match.matchId,
    focusPlayerId,
    champion: championById(
      match.championId,
      locale,
      match.dataDragonVersion,
      catalog,
    ),
    result: match.win ? "win" : "loss",
    resultLabel:
      locale === "tr"
        ? match.win
          ? "Galibiyet"
          : "Mağlubiyet"
        : match.win
          ? "Victory"
          : "Defeat",
    role: match.role,
    kda: `${match.kills} / ${match.deaths} / ${match.assists}`,
    creepScore: String(match.creepScore),
    duration: duration(match.durationSeconds),
    patch: match.gameVersion,
    items: match.itemIds
      .slice(0, 6)
      .map((id) => itemView(id, locale, match.dataDragonVersion, catalog)),
  };
}

const evidenceLabels: Record<string, Record<Locale, string>> = {
  "analysis.metric.cs_per_minute": {
    en: "Creep score per minute",
    tr: "Dakika başına minyon",
  },
  "analysis.csPerMinute": {
    en: "Creep score per minute",
    tr: "Dakika başına minyon",
  },
  "analysis.metric.vision_rate": { en: "Vision rate", tr: "Görüş oranı" },
};

function safeEvidence(
  labelKey: string,
  value: string | number | boolean,
  locale: Locale,
): string {
  const label =
    evidenceLabels[labelKey]?.[locale] ??
    (locale === "tr" ? "Doğrulanmış kanıt" : "Validated evidence");
  return `${label}: ${String(value)}`;
}

export async function getLocalPlayerView(
  locale: Locale,
  playerId: string,
): Promise<PlayerProfileViewModel> {
  const [player, matches] = await Promise.all([
    getLocalPlayer(playerId),
    getLocalPlayerMatches(playerId),
  ]);
  const catalogs = await catalogsForMatches(matches.items, locale);
  const rank = player.officialRank;
  const rows: MatchRowViewModel[] = matches.items.map((match) => ({
    id: match.matchId,
    focusPlayerId: playerId,
    champion: championById(
      match.championId,
      locale,
      match.dataDragonVersion,
      match.dataDragonVersion
        ? (catalogs.get(match.dataDragonVersion) ?? null)
        : null,
    ),
    result: match.win ? "win" : "loss",
    resultLabel:
      locale === "tr"
        ? match.win
          ? "Galibiyet"
          : "Mağlubiyet"
        : match.win
          ? "Victory"
          : "Defeat",
    role: match.role,
    kda: `${match.kills} / ${match.deaths} / ${match.assists}`,
    creepScore: String(match.creepScore),
    duration: duration(match.durationSeconds),
    patch: match.gameVersion,
    items: match.itemIds
      .slice(0, 6)
      .map((id) =>
        itemView(
          id,
          locale,
          match.dataDragonVersion,
          match.dataDragonVersion
            ? (catalogs.get(match.dataDragonVersion) ?? null)
            : null,
        ),
      ),
  }));
  const profileAssetVersion = matches.items[0]?.dataDragonVersion;
  return {
    disclosure: {
      mode: "local_development",
      label:
        locale === "tr" ? "Yerel gerçek Riot verisi" : "Local real Riot data",
    },
    playerId,
    riotId: `${player.currentRiotId.gameName}#${player.currentRiotId.tagLine}`,
    gameName: player.currentRiotId.gameName,
    tagLine: player.currentRiotId.tagLine,
    platform: player.platform,
    level: player.summonerLevel,
    rank: rank
      ? `${rank.tier} ${rank.division ?? ""} · ${rank.leaguePoints} LP`
      : null,
    rankRecord: rank ? `${rank.wins}W · ${rank.losses}L` : null,
    freshness: player.responseState,
    updatedLabel: new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(player.generatedAt)),
    champion: rows[0]?.champion ?? championById(0, locale),
    profileIcon:
      player.profileIconId !== undefined && profileAssetVersion
        ? profileIconDescriptor({
            profileIconId: player.profileIconId,
            version: profileAssetVersion,
            locale: staticLocale(locale),
            alt: `${player.currentRiotId.gameName} profile icon`,
          })
        : undefined,
    metrics: [
      {
        label: locale === "tr" ? "Resmî derece" : "Official rank",
        value: rank?.tier ?? "—",
        detail: rank ? `${rank.wins}W · ${rank.losses}L` : "RANKED_SOLO_5x5",
        source: "riot_fact",
      },
      {
        label: locale === "tr" ? "Saklanan maç" : "Stored matches",
        value: String(rows.length),
        detail: "QUEUE 420",
        source: "riot_fact",
      },
      {
        label: locale === "tr" ? "Yanıt durumu" : "Response state",
        value: matches.responseState,
        detail: "Local PostgreSQL",
        source: "derived",
      },
    ],
    matches: rows,
    limitations: player.limitations.concat(matches.limitations),
  };
}

export async function getLocalMatchHistoryView(
  locale: Locale,
  playerId: string,
  count: 10 | 20 | 50,
  cursor?: string,
): Promise<MatchHistoryViewModel> {
  const [player, matches] = await Promise.all([
    getLocalPlayer(playerId),
    getLocalPlayerMatches(playerId, { count, cursor }),
  ]);
  const catalogs = await catalogsForMatches(matches.items, locale);
  return {
    playerId,
    riotId: `${player.currentRiotId.gameName}#${player.currentRiotId.tagLine}`,
    responseState: matches.responseState,
    count,
    matches: matches.items.map((match) =>
      matchRow(
        match,
        locale,
        match.dataDragonVersion
          ? (catalogs.get(match.dataDragonVersion) ?? null)
          : null,
        playerId,
      ),
    ),
    nextCursor: matches.nextCursor,
    limitations: matches.limitations,
  };
}

function participantView(
  participant: Awaited<
    ReturnType<typeof getLocalMatch>
  >["participants"][number],
  locale: Locale,
  version?: string,
  catalog: DataDragonCatalog | null = null,
): ParticipantViewModel {
  return {
    participantId: participant.participantId,
    playerId: participant.playerId,
    teamId: participant.teamId,
    champion: championById(participant.championId, locale, version, catalog),
    role: participant.role,
    result: participant.win ? "win" : "loss",
    kda: `${participant.kills} / ${participant.deaths} / ${participant.assists}`,
    creepScore: String(participant.creepScore),
    gold: new Intl.NumberFormat(locale).format(participant.goldEarned),
    vision: String(participant.visionScore),
    items: participant.itemIds.map((id) =>
      itemView(id, locale, version, catalog),
    ),
    perks: participant.perkIds.map((id) =>
      runeView(id, locale, version, catalog),
    ),
    purchases: participant.purchasePath.map((purchase) => ({
      time: duration(Math.floor(purchase.timestampMs / 1000)),
      item: itemView(purchase.itemId, locale, version, catalog),
    })),
  };
}

export async function getLocalMatchView(
  locale: Locale,
  matchId: string,
  focusedPlayerId?: string,
): Promise<MatchDetailViewModel> {
  const match = await getLocalMatch(matchId);
  const catalog = await catalogFor(match.dataDragonVersion, locale);
  const teams = match.participants.map((participant) =>
    participantView(participant, locale, match.dataDragonVersion, catalog),
  );
  const focused = selectFocusedParticipant(teams, focusedPlayerId);
  if (!focused) throw new Error("match_has_no_participants");
  const resolvedFocusedPlayerId =
    focusedPlayerId && focused.playerId === focusedPlayerId
      ? focusedPlayerId
      : undefined;
  const mappedFindings: FindingViewModel[] = match.findings.map((finding) => ({
    id: finding.findingId,
    title: locale === "tr" ? "Deterministik bulgu" : "Deterministic finding",
    summary:
      locale === "tr"
        ? "Önerilen eylem, aşağıdaki doğrulanmış kanıtlara bağlıdır."
        : "The suggested action is tied to the validated evidence below.",
    severity: finding.severity,
    confidence:
      finding.confidence >= 0.8
        ? "high"
        : finding.confidence >= 0.55
          ? "medium"
          : "low",
    time: new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(
      new Date(finding.occurredAt),
    ),
    evidence: finding.evidence.map((evidence) =>
      safeEvidence(evidence.labelKey, evidence.value, locale),
    ),
    limitations: finding.limitations,
    ruleVersion: finding.ruleVersion,
  }));
  return {
    id: match.matchId,
    focusedPlayerId: resolvedFocusedPlayerId,
    platform: match.platform,
    result: focused.result,
    duration: duration(match.durationSeconds),
    patch: match.gameVersion,
    dataDragonVersion: match.dataDragonVersion ?? "unavailable",
    playedAt: match.startedAt,
    focusedParticipant: focused,
    teams,
    findings: mappedFindings,
    limitations: match.limitations,
  };
}

export async function getLocalChampionDirectory(
  locale: Locale,
): Promise<readonly ChampionViewModel[]> {
  const catalog = await catalogFor(DEMO_DATA_DRAGON_VERSION, locale);
  const ids = catalog
    ? Array.from(catalog.champions.keys())
    : championDirectory.map((entry) => entry.id);
  return ids
    .map((id) => {
      const champion = championById(
        id,
        locale,
        DEMO_DATA_DRAGON_VERSION,
        catalog,
      );
      return catalog ? { ...champion, roles: LOCAL_CHAMPION_ROLES } : champion;
    })
    .sort((left, right) => left.name.localeCompare(right.name, locale));
}

export async function getLocalChampionRoleView(
  locale: Locale,
  championSlug: string,
  roleSlug: string,
): Promise<ChampionRoleViewModel | null> {
  const normalizedRole = roleSlug.trim().toLowerCase();
  const role = roleToContract(normalizedRole);
  if (!role) return null;
  const catalog = await catalogFor(DEMO_DATA_DRAGON_VERSION, locale);
  const championId = localChampionIdBySlug(catalog, championSlug);
  if (!championId) return null;
  let statistics: Awaited<ReturnType<typeof getLocalChampionRole>>;
  try {
    statistics = await getLocalChampionRole(championId, role);
  } catch (error) {
    if (error instanceof LocalRiotApiError && error.status === 404) {
      return {
        champion: championById(
          championId,
          locale,
          DEMO_DATA_DRAGON_VERSION,
          catalog,
        ),
        role: normalizedRole,
        cohortLabel:
          locale === "tr"
            ? "Henüz gözlemlenen kohort yok"
            : "No observed cohort yet",
        responseState: "insufficient_sample",
        metrics: [],
        matchupLinks: [],
        limitations: [
          locale === "tr"
            ? "Bu şampiyon ve rol için henüz gözlemlenen Dereceli Tek/Çift kohortu yok."
            : "No observed Ranked Solo/Duo cohort exists for this champion and role yet.",
        ],
      };
    }
    throw error;
  }
  const limitations = Array.from(
    new Set([
      ...statistics.winRate.limitations,
      ...statistics.averageKda.limitations,
      ...statistics.averageCreepScorePerMinute.limitations,
      ...statistics.averageGoldPerMinute.limitations,
      locale === "tr"
        ? "Build ve rün arketipleri champion-role sözleşmesinde yoktur."
        : "Build and rune archetypes are not in the champion-role contract.",
    ]),
  );
  return {
    champion: championById(
      championId,
      locale,
      DEMO_DATA_DRAGON_VERSION,
      catalog,
    ),
    role: normalizedRole,
    cohortLabel: cohortLabel(statistics.winRate, locale),
    responseState: statistics.responseState,
    metrics:
      statistics.responseState === "insufficient_sample"
        ? []
        : [
            metricView(
              locale === "tr" ? "Kazanma oranı" : "Win rate",
              statistics.winRate,
              locale,
              "percent",
            ),
            metricView("KDA", statistics.averageKda, locale),
            metricView("CS/min", statistics.averageCreepScorePerMinute, locale),
            metricView(
              locale === "tr" ? "Altın/dk" : "Gold/min",
              statistics.averageGoldPerMinute,
              locale,
            ),
          ],
    matchupLinks: [],
    limitations,
  };
}

export async function getLocalMatchupView(
  locale: Locale,
  championSlug: string,
  roleSlug: string,
  opponentSlug: string,
): Promise<MatchupViewModel | null> {
  const normalizedRole = roleSlug.trim().toLowerCase();
  const role = roleToContract(normalizedRole);
  if (!role) return null;
  const catalog = await catalogFor(DEMO_DATA_DRAGON_VERSION, locale);
  const championId = localChampionIdBySlug(catalog, championSlug);
  const opponentId = localChampionIdBySlug(catalog, opponentSlug);
  if (!championId || !opponentId || championId === opponentId) return null;
  let aggregate: Awaited<ReturnType<typeof getLocalMatchup>>;
  try {
    aggregate = await getLocalMatchup(championId, role, opponentId);
  } catch (error) {
    if (error instanceof LocalRiotApiError && error.status === 404) {
      return {
        champion: championById(
          championId,
          locale,
          DEMO_DATA_DRAGON_VERSION,
          catalog,
        ),
        opponent: championById(
          opponentId,
          locale,
          DEMO_DATA_DRAGON_VERSION,
          catalog,
        ),
        role: normalizedRole,
        responseState: "insufficient_sample",
        metrics: [],
        buildPaths: [],
        runePages: [],
        limitations: [
          locale === "tr"
            ? "Bu şampiyon, rol ve rakip için henüz gözlemlenen Dereceli Tek/Çift kohortu yok."
            : "No observed Ranked Solo/Duo cohort exists for this champion, role, and opponent yet.",
        ],
      };
    }
    throw error;
  }
  return {
    champion: championById(
      championId,
      locale,
      DEMO_DATA_DRAGON_VERSION,
      catalog,
    ),
    opponent: championById(
      opponentId,
      locale,
      DEMO_DATA_DRAGON_VERSION,
      catalog,
    ),
    role: normalizedRole,
    responseState: aggregate.responseState,
    metrics:
      aggregate.responseState === "insufficient_sample"
        ? []
        : [
            metricView(
              locale === "tr" ? "Kazanma oranı" : "Win rate",
              aggregate.winRate,
              locale,
              "percent",
            ),
          ],
    buildPaths: aggregate.buildPaths.map((path) => ({
      items: path.itemIds.map((itemId) =>
        itemView(itemId, locale, DEMO_DATA_DRAGON_VERSION, catalog),
      ),
      sample: new Intl.NumberFormat(locale).format(path.sampleSize),
      observed: new Intl.NumberFormat(locale, {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(path.observedWinRate),
      limitation: path.limitations.join(" "),
    })),
    runePages: aggregate.runePages.map((page) => ({
      perks: page.perkIds.map((perkId) =>
        runeView(perkId, locale, DEMO_DATA_DRAGON_VERSION, catalog),
      ),
      sample: new Intl.NumberFormat(locale).format(page.sampleSize),
      observed: new Intl.NumberFormat(locale, {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(page.observedWinRate),
    })),
    limitations: aggregate.winRate.limitations,
  };
}

function categoryLabel(
  category: SpecialistBoard["items"][number]["category"],
  locale: Locale,
): string {
  const labels = {
    pure_otp: locale === "tr" ? "Saf OTP" : "Pure OTP",
    otp: "OTP",
    champion_main: locale === "tr" ? "Şampiyon Ana Oyuncusu" : "Champion Main",
    verified_specialist:
      locale === "tr" ? "Doğrulanmış Uzman" : "Verified Specialist",
    inactive: locale === "tr" ? "Aktif Değil" : "Inactive",
  };
  return labels[category];
}

function officialRank(
  rank: SpecialistBoard["items"][number]["officialRank"],
): string {
  return rank
    ? `${rank.tier}${rank.division ? ` ${rank.division}` : ""} · ${rank.leaguePoints} LP`
    : "—";
}

function specialistRow(
  item: SpecialistBoard["items"][number],
  locale: Locale,
  winRate = "—",
  catalog: DataDragonCatalog | null = null,
): SpecialistRowViewModel {
  return {
    playerId: item.playerId,
    riotId: `${item.currentRiotId.gameName}#${item.currentRiotId.tagLine}`,
    platform: item.platform,
    champion: championById(
      item.championId,
      locale,
      DEMO_DATA_DRAGON_VERSION,
      catalog,
    ),
    role: item.role,
    category: categoryLabel(item.category, locale),
    officialRank: officialRank(item.officialRank),
    score: item.specialistScore,
    confidence: confidence(item.confidence),
    sample: new Intl.NumberFormat(locale).format(item.sampleSize),
    winRate,
    method: item.methodologyVersion,
  };
}

export async function getLocalSpecialistBoardView(
  locale: Locale,
  filters: LocalSpecialistFilters = {},
): Promise<readonly SpecialistRowViewModel[]> {
  const [board, catalog] = await Promise.all([
    getLocalSpecialists(filters),
    catalogFor(DEMO_DATA_DRAGON_VERSION, locale),
  ]);
  return board.items.map((item) => specialistRow(item, locale, "—", catalog));
}

export async function getLocalSpecialistProfileView(
  locale: Locale,
  playerId: string,
): Promise<SpecialistProfileViewModel> {
  const profile = await getLocalSpecialist(playerId);
  const recentCatalogs = await catalogsForMatches(
    profile.recentMatches,
    locale,
  );
  const specialistCatalog = await catalogFor(DEMO_DATA_DRAGON_VERSION, locale);
  const observedWinRate = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(profile.championStatistics.winRate.value);
  return {
    ...specialistRow(
      profile.specialist,
      locale,
      observedWinRate,
      specialistCatalog,
    ),
    metrics: [
      {
        label: locale === "tr" ? "Resmî derece" : "Official rank",
        value: officialRank(profile.specialist.officialRank),
        detail: "RANKED_SOLO_5x5",
        source: "riot_fact",
      },
      {
        label: locale === "tr" ? "Uzmanlık skoru" : "Specialist score",
        value: profile.specialist.specialistScore.toFixed(1),
        detail: categoryLabel(profile.specialist.category, locale),
        source: "derived",
        sample: String(profile.specialist.sampleSize),
        confidence: confidence(profile.specialist.confidence),
        method: profile.specialist.methodologyVersion,
      },
      metricView(
        locale === "tr" ? "Gözlemlenen kazanma" : "Observed win rate",
        profile.championStatistics.winRate,
        locale,
        "percent",
      ),
    ],
    recentMatches: profile.recentMatches.map((match) =>
      matchRow(
        match,
        locale,
        match.dataDragonVersion
          ? (recentCatalogs.get(match.dataDragonVersion) ?? null)
          : null,
        playerId,
      ),
    ),
    limitations: Array.from(
      new Set([
        ...profile.specialist.limitations,
        ...profile.championStatistics.winRate.limitations,
      ]),
    ),
  };
}
