import "server-only";

import type { Locale } from "@summonstats/contracts";
import {
  itemIconDescriptor,
  runeIconDescriptor,
  type StaticDataLocale,
} from "@summonstats/static-data";

import {
  demoPlayer,
  findings,
  matchup,
  recentMatches,
  specialists,
} from "@/lib/demo-data";
import {
  championDirectory,
  championIcon,
  championSplash,
  DEMO_DATA_DRAGON_VERSION,
  resolveChampion,
  type ChampionDirectoryEntry,
} from "@web/data/static/champions";
import type {
  ChampionRoleViewModel,
  ChampionViewModel,
  GameIconViewModel,
  HomePageViewModel,
  MatchDetailViewModel,
  MatchHistoryViewModel,
  MatchRowViewModel,
  MatchupViewModel,
  ParticipantViewModel,
  PlayerProfileViewModel,
  SpecialistProfileViewModel,
  SpecialistRowViewModel,
} from "@web/view-models/public";

function staticLocale(locale: Locale): StaticDataLocale {
  return locale === "tr" ? "tr_TR" : "en_US";
}

function demoItem(
  id: number,
  name: Record<Locale, string>,
  locale: Locale,
): GameIconViewModel {
  return {
    id,
    name: name[locale],
    asset: itemIconDescriptor({
      itemId: id,
      itemName: name[locale],
      version: DEMO_DATA_DRAGON_VERSION,
      locale: staticLocale(locale),
    }),
  };
}

function demoItems(locale: Locale): GameIconViewModel[] {
  return [
    demoItem(3802, { en: "Lost Chapter", tr: "Kayıp Cilt" }, locale),
    demoItem(6655, { en: "Luden's Companion", tr: "Luden'in Dostu" }, locale),
    demoItem(4628, { en: "Horizon Focus", tr: "Ufukgetiren" }, locale),
  ];
}

function demoRunes(locale: Locale): GameIconViewModel[] {
  const runes = [
    {
      id: 8112,
      names: { en: "Electrocute", tr: "Elektrik Ver" },
      imagePath: "perk-images/Styles/Domination/Electrocute/Electrocute.png",
    },
    {
      id: 8139,
      names: { en: "Taste of Blood", tr: "Kan Tadı" },
      imagePath:
        "perk-images/Styles/Domination/TasteOfBlood/GreenTerror_TasteOfBlood.png",
    },
    {
      id: 8138,
      names: { en: "Eyeball Collection", tr: "Gözyuvarı Koleksiyonu" },
      imagePath:
        "perk-images/Styles/Domination/EyeballCollection/EyeballCollection.png",
    },
    {
      id: 8106,
      names: { en: "Ultimate Hunter", tr: "Mükemmel Avcı" },
      imagePath:
        "perk-images/Styles/Domination/UltimateHunter/UltimateHunter.png",
    },
  ] as const;
  return runes.map((rune) => ({
    id: rune.id,
    name: rune.names[locale],
    asset: runeIconDescriptor({
      imagePath: rune.imagePath,
      runeName: rune.names[locale],
      version: DEMO_DATA_DRAGON_VERSION,
      locale: staticLocale(locale),
    }),
  }));
}

function champion(
  entry: ChampionDirectoryEntry,
  locale: Locale,
): ChampionViewModel {
  return {
    id: entry.id,
    slug: entry.slug,
    name: entry.names[locale],
    roles: entry.roles,
    icon: championIcon(entry, locale),
    splash: championSplash(entry, locale),
  };
}

function requiredChampion(slug: string, locale: Locale): ChampionViewModel {
  const entry = resolveChampion(slug);
  if (!entry) throw new Error("demo_champion_not_allowlisted");
  return champion(entry, locale);
}

function confidence(value: "high" | "medium" | "low") {
  return value;
}

function matchRows(locale: Locale): MatchRowViewModel[] {
  return recentMatches.map((match) => ({
    id: match.id,
    focusPlayerId: demoPlayer.id,
    champion: requiredChampion(match.champion.toLowerCase(), locale),
    result: match.tone,
    resultLabel:
      locale === "tr"
        ? match.tone === "win"
          ? "Galibiyet"
          : "Mağlubiyet"
        : match.result,
    role: locale === "tr" ? "Orta" : "Middle",
    kda: match.kda,
    creepScore: String(match.cs),
    duration: match.duration,
    patch: "16.13",
    items: demoItems(locale),
  }));
}

function specialistRow(
  item: (typeof specialists)[number],
  locale: Locale,
): SpecialistRowViewModel {
  return {
    playerId: item.id,
    riotId: item.riotId,
    platform: item.platform,
    champion: requiredChampion(item.champion.toLowerCase(), locale),
    role: item.role,
    category: item.category,
    officialRank: item.officialRank,
    score: item.score,
    confidence: confidence(item.confidence),
    sample: `${item.games}`,
    winRate: `${item.winRate}%`,
    method: "specialist-v1",
  };
}

export function getDemoChampionDirectory(
  locale: Locale,
): readonly ChampionViewModel[] {
  return championDirectory.map((entry) => champion(entry, locale));
}

export function getDemoHome(locale: Locale): HomePageViewModel {
  return {
    disclosure: {
      mode: "demo",
      label: locale === "tr" ? "Kurgusal demo verisi" : "Fictional demo data",
    },
    featuredPlayer: {
      playerId: demoPlayer.id,
      riotId: demoPlayer.riotId,
      platform: demoPlayer.platform,
      rank: demoPlayer.rank,
      champion: requiredChampion("ahri", locale),
      score: demoPlayer.score,
      confidence: demoPlayer.confidence,
      metrics: [
        {
          label: locale === "tr" ? "Şampiyon oranı" : "Champion share",
          value: `${demoPlayer.championShare}%`,
          detail: `${demoPlayer.championGames} ${locale === "tr" ? "maç" : "matches"}`,
          source: "derived",
          sample: "60",
          confidence: "high",
          method: "specialist-v1",
        },
        {
          label: locale === "tr" ? "Düzeltilmiş kazanma" : "Adjusted win rate",
          value: `${demoPlayer.adjustedWinRate}%`,
          detail: "Ahri · Middle",
          source: "derived",
          sample: "43",
          confidence: "high",
          method: "beta-binomial-v1",
        },
        {
          label: locale === "tr" ? "Son form" : "Recent form",
          value: "7–3",
          detail: locale === "tr" ? "Son 10 dereceli" : "Last 10 ranked",
          source: "riot_fact",
        },
      ],
    },
    featuredSpecialists: specialists
      .slice(0, 3)
      .map((item) => specialistRow(item, locale)),
  };
}

export function getDemoPlayer(
  locale: Locale,
  playerId: string,
): PlayerProfileViewModel | null {
  if (playerId !== demoPlayer.id) return null;
  return {
    disclosure: {
      mode: "demo",
      label: locale === "tr" ? "Kurgusal demo verisi" : "Fictional demo data",
    },
    playerId,
    riotId: demoPlayer.riotId,
    gameName: demoPlayer.riotId.split("#")[0] ?? demoPlayer.riotId,
    tagLine: demoPlayer.riotId.split("#")[1] ?? "EUW",
    platform: demoPlayer.platform,
    level: demoPlayer.level,
    rank: demoPlayer.rank,
    rankRecord: demoPlayer.record,
    freshness: "fresh",
    updatedLabel: demoPlayer.freshness,
    champion: requiredChampion("ahri", locale),
    specialist: {
      category: "OTP · Ahri Middle",
      score: demoPlayer.score,
      confidence: demoPlayer.confidence,
      method: demoPlayer.methodology,
      sample: "60",
    },
    metrics: [
      {
        label: locale === "tr" ? "Resmî derece" : "Official rank",
        value: "GM · 742 LP",
        detail: "RANKED_SOLO_5x5",
        source: "riot_fact",
      },
      {
        label: locale === "tr" ? "Şampiyon oranı" : "Champion share",
        value: `${demoPlayer.championShare}%`,
        detail: `${demoPlayer.championGames} Ahri`,
        source: "derived",
        sample: "60",
        confidence: "high",
        method: "specialist-v1",
      },
      {
        label: locale === "tr" ? "Düzeltilmiş kazanma" : "Adjusted win rate",
        value: `${demoPlayer.adjustedWinRate}%`,
        detail: "20-game prior",
        source: "derived",
        sample: "43",
        confidence: "high",
        method: "beta-binomial-v1",
      },
      {
        label: "KDA",
        value: demoPlayer.kda,
        detail: `${demoPlayer.csPerMinute} CS/min`,
        source: "riot_fact",
      },
    ],
    matches: matchRows(locale),
    limitations: [
      locale === "tr"
        ? "Bu profil izole demo fixture’ıdır."
        : "This profile is an isolated demo fixture.",
      locale === "tr"
        ? "Ustalık ve oyuncu trendleri sözleşmede yoktur."
        : "Mastery and player trends are not contracted.",
    ],
  };
}

export function getDemoMatchHistory(
  locale: Locale,
  playerId: string,
  count: 10 | 20 | 50,
): MatchHistoryViewModel | null {
  if (playerId !== demoPlayer.id) return null;
  return {
    playerId,
    riotId: demoPlayer.riotId,
    responseState: "fresh",
    count,
    matches: matchRows(locale).slice(0, count),
    limitations: [
      locale === "tr"
        ? "Yalnız Dereceli Tek/Çift kuyruk 420."
        : "Ranked Solo/Duo queue 420 only.",
    ],
  };
}

function participant(
  participantId: number,
  locale: Locale,
  teamId: 100 | 200,
  championSlug: string,
  win: boolean,
  playerId?: string,
): ParticipantViewModel {
  return {
    participantId,
    playerId,
    teamId,
    champion: requiredChampion(championSlug, locale),
    role:
      participantId % 5 === 3
        ? "MIDDLE"
        : ["TOP", "JUNGLE", "BOTTOM", "UTILITY"][participantId % 4]!,
    result: win ? "win" : "loss",
    kda:
      participantId === 3
        ? "8 / 2 / 11"
        : `${2 + (participantId % 7)} / ${2 + (participantId % 5)} / ${3 + (participantId % 9)}`,
    creepScore: String(145 + participantId * 11),
    gold: new Intl.NumberFormat(locale).format(9_800 + participantId * 420),
    vision: String(12 + participantId * 2),
    items: demoItems(locale),
    perks: demoRunes(locale),
    purchases:
      participantId === 3
        ? [
            { time: "04:12", item: demoItems(locale)[0]! },
            { time: "10:48", item: demoItems(locale)[1]! },
          ]
        : [],
  };
}

export function getDemoMatch(
  locale: Locale,
  matchId: string,
  focusedPlayerId?: string,
): MatchDetailViewModel | null {
  const known = new Set<string>(recentMatches.map((match) => match.id));
  known.add("EUW1_DEMO_001");
  if (
    !known.has(matchId as (typeof recentMatches)[number]["id"]) &&
    matchId !== "EUW1_DEMO_001"
  )
    return null;
  const slugs = [
    "irelia",
    "kindred",
    "ahri",
    "jinx",
    "nautilus",
    "irelia",
    "kindred",
    "syndra",
    "jinx",
    "nautilus",
  ];
  const teams = slugs.map((slug, index) =>
    participant(
      index + 1,
      locale,
      index < 5 ? 100 : 200,
      slug,
      index < 5,
      index === 2 ? demoPlayer.id : undefined,
    ),
  );
  const focused =
    teams.find((entry) => entry.playerId === focusedPlayerId) ?? teams[2]!;
  return {
    id: matchId,
    focusedPlayerId:
      focused.playerId === focusedPlayerId ? focusedPlayerId : demoPlayer.id,
    platform: "EUW1",
    result: focused.result,
    duration: "29:42",
    patch: "16.13",
    dataDragonVersion: "16.13.1",
    playedAt: "2026-07-14T18:30:00.000Z",
    focusedParticipant: focused,
    teams,
    findings: findings.map((finding) => ({
      id: finding.id,
      title: finding.title,
      summary: finding.summary,
      severity: finding.severity,
      confidence: finding.confidence,
      time: finding.time ?? (locale === "tr" ? "Maç içi" : "In match"),
      evidence: finding.evidence,
      limitations: finding.limitation ? [finding.limitation] : [],
      ruleVersion: finding.ruleVersion,
    })),
    limitations: [
      locale === "tr"
        ? "Rol ve koridor rakibi eşlemesi yaklaşık olabilir."
        : "Role and lane-opponent assignment may be approximate.",
    ],
  };
}

export function getDemoChampionRole(
  locale: Locale,
  championSlug: string,
  role: string,
): ChampionRoleViewModel | null {
  const entry = resolveChampion(championSlug);
  const normalizedRole = role.toLowerCase();
  if (!entry || !entry.roles.includes(normalizedRole as never)) return null;
  const selected = champion(entry, locale);
  return {
    champion: selected,
    role: normalizedRole,
    cohortLabel: "Master+ · 16.13–16.14 · EUW/KR/TR/NA",
    responseState:
      selected.slug === "ahri" && normalizedRole === "middle"
        ? "fresh"
        : "insufficient_sample",
    metrics:
      selected.slug === "ahri" && normalizedRole === "middle"
        ? [
            {
              label: locale === "tr" ? "Kazanma oranı" : "Win rate",
              value: "50.9%",
              detail: "Master+ · 16.13–16.14",
              source: "derived",
              sample: "14,206",
              confidence: "high",
              method: "champion-role-v1",
            },
            {
              label: "KDA",
              value: "5.4",
              detail: locale === "tr" ? "Ortalama" : "Average",
              source: "derived",
              sample: "14,206",
              confidence: "high",
              method: "champion-role-v1",
            },
            {
              label: "CS/min",
              value: "8.0",
              detail: locale === "tr" ? "Ortalama" : "Average",
              source: "derived",
              sample: "14,206",
              confidence: "high",
              method: "champion-role-v1",
            },
            {
              label: locale === "tr" ? "Altın/dk" : "Gold/min",
              value: "425",
              detail: locale === "tr" ? "Ortalama" : "Average",
              source: "derived",
              sample: "14,206",
              confidence: "high",
              method: "champion-role-v1",
            },
          ]
        : [],
    matchupLinks:
      selected.slug === "ahri"
        ? [
            {
              opponent: requiredChampion("syndra", locale),
              href: `/${locale}/matchups/ahri/middle/syndra`,
            },
          ]
        : [],
    limitations: [
      locale === "tr"
        ? "Build ve rün arketipleri bu sözleşmede yoktur."
        : "Build and rune archetypes are not in this contract.",
    ],
  };
}

export function getDemoMatchup(
  locale: Locale,
  championSlug: string,
  role: string,
  opponentSlug: string,
): MatchupViewModel | null {
  if (
    championSlug !== "ahri" ||
    opponentSlug !== "syndra" ||
    role.toLowerCase() !== "middle"
  )
    return null;
  return {
    champion: requiredChampion("ahri", locale),
    opponent: requiredChampion("syndra", locale),
    role: "middle",
    responseState: "fresh",
    metrics: [
      {
        label: locale === "tr" ? "Kazanma oranı" : "Win rate",
        value: `${matchup.winRate}%`,
        detail: locale === "tr" ? "Ham gözlem" : "Raw observation",
        source: "derived",
        sample: String(matchup.sample),
        confidence: "high",
        method: "matchup-v1",
      },
      {
        label: locale === "tr" ? "Düzeltilmiş oran" : "Adjusted rate",
        value: `${matchup.adjustedWinRate}%`,
        detail: "Master+ · EUW1",
        source: "derived",
        sample: String(matchup.sample),
        confidence: "high",
        method: "matchup-v1",
      },
      {
        label: locale === "tr" ? "Koridor farkı" : "Lane delta",
        value: matchup.laneDelta,
        detail: "@ 15",
        source: "derived",
        sample: String(matchup.sample),
        confidence: "medium",
        method: "lane-assignment-v1",
      },
    ],
    buildPaths: [
      {
        items: demoItems(locale),
        sample: "611",
        observed: "58.6%",
        limitation:
          locale === "tr"
            ? "Satın alma zamanı ve oyun durumu etkiler."
            : "Purchase time and game state affect this observation.",
      },
    ],
    runePages: [
      {
        perks: demoRunes(locale),
        sample: "2,911",
        observed: "51.7%",
      },
    ],
    limitations: [
      locale === "tr"
        ? "Bu gözlemler nedensellik iddiası taşımaz."
        : "These observations do not claim causality.",
    ],
  };
}

export function getDemoSpecialists(
  locale: Locale,
): readonly SpecialistRowViewModel[] {
  return specialists.map((item) => specialistRow(item, locale));
}

export function getDemoSpecialist(
  locale: Locale,
  playerId: string,
): SpecialistProfileViewModel | null {
  const item = specialists.find((candidate) => candidate.id === playerId);
  if (!item) return null;
  const row = specialistRow(item, locale);
  return {
    ...row,
    metrics: [
      {
        label: locale === "tr" ? "Resmî derece" : "Official rank",
        value: item.officialRank.split(" · ")[0] ?? item.officialRank,
        detail: item.officialRank.split(" · ")[1] ?? "Ranked Solo",
        source: "riot_fact",
      },
      {
        label: locale === "tr" ? "Uzmanlık skoru" : "Specialist score",
        value: item.score.toFixed(1),
        detail: item.category,
        source: "derived",
        sample: String(item.games),
        confidence: item.confidence,
        method: "specialist-v1",
      },
      {
        label: locale === "tr" ? "Gözlemlenen kazanma" : "Observed win rate",
        value: `${item.winRate}%`,
        detail: `${item.games} ${locale === "tr" ? "maç" : "matches"}`,
        source: "riot_fact",
      },
    ],
    recentMatches: matchRows(locale).slice(0, 3),
    limitations: [
      locale === "tr"
        ? "Oyuncuya özel skor bileşenleri public sözleşmede yoktur."
        : "Player-specific score components are not in the public contract.",
    ],
  };
}

export { DEMO_DATA_DRAGON_VERSION };
