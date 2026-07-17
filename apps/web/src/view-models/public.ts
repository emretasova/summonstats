import type { GameAssetDescriptor } from "@summonstats/static-data";

export type DataDisclosure = {
  mode: "demo" | "local_development" | "public";
  label: string;
};

export type MetricViewModel = {
  label: string;
  value: string;
  detail: string;
  source: "riot_fact" | "derived" | "editorial";
  sample?: string;
  confidence?: "high" | "medium" | "low";
  method?: string;
};

export type ChampionViewModel = {
  id: number;
  slug: string;
  name: string;
  roles: readonly string[];
  icon: GameAssetDescriptor;
  splash: GameAssetDescriptor;
};

export type GameIconViewModel = {
  id: number;
  name: string;
  asset: GameAssetDescriptor;
};

export type MatchRowViewModel = {
  id: string;
  focusPlayerId?: string;
  champion: ChampionViewModel;
  result: "win" | "loss";
  resultLabel: string;
  role: string;
  kda: string;
  creepScore: string;
  duration: string;
  patch: string;
  items: readonly GameIconViewModel[];
};

export type HomePageViewModel = {
  disclosure: DataDisclosure;
  featuredPlayer: {
    playerId: string;
    riotId: string;
    platform: string;
    rank: string;
    champion: ChampionViewModel;
    score: number;
    confidence: "high" | "medium" | "low";
    metrics: readonly MetricViewModel[];
  };
  featuredSpecialists: readonly SpecialistRowViewModel[];
};

export type PlayerProfileViewModel = {
  disclosure: DataDisclosure;
  playerId: string;
  riotId: string;
  gameName: string;
  tagLine: string;
  platform: string;
  level: number;
  rank: string | null;
  rankRecord: string | null;
  freshness: "fresh" | "stale" | "refreshing";
  updatedLabel: string;
  champion: ChampionViewModel;
  profileIcon?: GameAssetDescriptor;
  specialist?: {
    category: string;
    score: number;
    confidence: "high" | "medium" | "low";
    method: string;
    sample: string;
  };
  metrics: readonly MetricViewModel[];
  matches: readonly MatchRowViewModel[];
  limitations: readonly string[];
};

export type MatchHistoryViewModel = {
  playerId: string;
  riotId: string;
  responseState: "fresh" | "stale" | "refreshing";
  count: 10 | 20 | 50;
  matches: readonly MatchRowViewModel[];
  nextCursor?: string;
  limitations: readonly string[];
};

export type ParticipantViewModel = {
  participantId: number;
  playerId?: string;
  teamId: 100 | 200;
  champion: ChampionViewModel;
  role: string;
  result: "win" | "loss";
  kda: string;
  creepScore: string;
  gold: string;
  vision: string;
  items: readonly GameIconViewModel[];
  perks: readonly GameIconViewModel[];
  purchases: readonly { time: string; item: GameIconViewModel }[];
};

export type FindingViewModel = {
  id: string;
  title: string;
  summary: string;
  severity: "positive" | "neutral" | "attention";
  confidence: "high" | "medium" | "low";
  time: string;
  evidence: readonly string[];
  limitations: readonly string[];
  ruleVersion: string;
};

export type MatchDetailViewModel = {
  id: string;
  focusedPlayerId?: string;
  platform: string;
  result: "win" | "loss";
  duration: string;
  patch: string;
  dataDragonVersion: string;
  playedAt: string;
  focusedParticipant: ParticipantViewModel;
  teams: readonly ParticipantViewModel[];
  findings: readonly FindingViewModel[];
  limitations: readonly string[];
};

export type ChampionRoleViewModel = {
  champion: ChampionViewModel;
  role: string;
  cohortLabel: string;
  responseState: "fresh" | "stale" | "insufficient_sample";
  metrics: readonly MetricViewModel[];
  matchupLinks: readonly { opponent: ChampionViewModel; href: string }[];
  limitations: readonly string[];
};

export type MatchupViewModel = {
  champion: ChampionViewModel;
  opponent: ChampionViewModel;
  role: string;
  responseState: "fresh" | "stale" | "insufficient_sample";
  metrics: readonly MetricViewModel[];
  buildPaths: readonly {
    items: readonly GameIconViewModel[];
    sample: string;
    observed: string;
    limitation: string;
  }[];
  runePages: readonly {
    perks: readonly GameIconViewModel[];
    sample: string;
    observed: string;
  }[];
  limitations: readonly string[];
};

export type SpecialistRowViewModel = {
  playerId: string;
  riotId: string;
  platform: string;
  champion: ChampionViewModel;
  role: string;
  category: string;
  officialRank: string;
  score: number;
  confidence: "high" | "medium" | "low";
  sample: string;
  winRate: string;
  method: string;
};

export type SpecialistProfileViewModel = SpecialistRowViewModel & {
  metrics: readonly MetricViewModel[];
  recentMatches: readonly MatchRowViewModel[];
  limitations: readonly string[];
};
