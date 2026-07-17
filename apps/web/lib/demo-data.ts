import type {
  SpecialistSummary,
  StructuredFinding,
} from "@summonstats/contracts";

import { DATA_MODE } from "./data-mode";

if (DATA_MODE !== "demo") {
  throw new Error("Demo fixtures may only be loaded in demo data mode.");
}

export const demoPlayer = {
  id: "atlas-7",
  riotId: "Atlas Seven#EUW",
  platform: "EUW1",
  level: 684,
  rank: "Grandmaster · 742 LP",
  record: "36W · 24L",
  primaryChampion: "Ahri",
  primaryRole: "Middle",
  championShare: 72,
  recentWinRate: 61.7,
  adjustedWinRate: 59.8,
  score: 86.4,
  confidence: "high" as const,
  freshness: "8 min ago",
  methodology: "specialist-v1",
  championGames: 43,
  kda: "5.7 / 3.1 / 7.9",
  csPerMinute: 8.1,
};

export const specialists: SpecialistSummary[] = [
  {
    id: "solara",
    riotId: "Solara#KR1",
    platform: "KR",
    champion: "Irelia",
    role: "Top",
    category: "Pure OTP",
    officialRank: "Challenger · 1,284 LP",
    score: 94.2,
    confidence: "high",
    games: 88,
    winRate: 61.4,
  },
  {
    id: "atlas-7",
    riotId: "Atlas Seven#EUW",
    platform: "EUW1",
    champion: "Ahri",
    role: "Middle",
    category: "OTP",
    officialRank: "Grandmaster · 742 LP",
    score: 86.4,
    confidence: "high",
    games: 43,
    winRate: 61.7,
  },
  {
    id: "saltline",
    riotId: "Saltline#TR1",
    platform: "TR1",
    champion: "Nautilus",
    role: "Support",
    category: "Pure OTP",
    officialRank: "Challenger · 904 LP",
    score: 91.7,
    confidence: "high",
    games: 76,
    winRate: 58.9,
  },
  {
    id: "northstar",
    riotId: "Northstar#NA1",
    platform: "NA1",
    champion: "Kindred",
    role: "Jungle",
    category: "OTP",
    officialRank: "Grandmaster · 688 LP",
    score: 84.9,
    confidence: "medium",
    games: 51,
    winRate: 57.2,
  },
];

export const recentMatches = [
  {
    id: "EUW1-7430091182",
    champion: "Ahri",
    result: "Victory",
    kda: "8 / 2 / 11",
    cs: 241,
    duration: "29:42",
    score: 88,
    tone: "win",
  },
  {
    id: "EUW1-7430017741",
    champion: "Ahri",
    result: "Defeat",
    kda: "4 / 5 / 6",
    cs: 214,
    duration: "31:08",
    score: 63,
    tone: "loss",
  },
  {
    id: "EUW1-7429845033",
    champion: "Ahri",
    result: "Victory",
    kda: "10 / 1 / 9",
    cs: 228,
    duration: "27:16",
    score: 94,
    tone: "win",
  },
  {
    id: "EUW1-7429621940",
    champion: "Orianna",
    result: "Victory",
    kda: "3 / 2 / 14",
    cs: 252,
    duration: "34:27",
    score: 81,
    tone: "win",
  },
  {
    id: "EUW1-7429451112",
    champion: "Ahri",
    result: "Defeat",
    kda: "6 / 4 / 5",
    cs: 196,
    duration: "26:55",
    score: 71,
    tone: "loss",
  },
] as const;

export const findings: StructuredFinding[] = [
  {
    id: "economy-tempo-01",
    category: "economy",
    severity: "positive",
    title: "First item arrived ahead of the cohort",
    summary:
      "Your first completed item was 74 seconds earlier than the comparable Ahri middle cohort.",
    evidence: [
      "Everfrost completed at 10:48",
      "Cohort median: 12:02",
      "Gold at 10:00: +412 vs lane opponent",
    ],
    time: "10:48",
    confidence: "high",
    ruleVersion: "economy.item-timing.v1",
  },
  {
    id: "objective-window-02",
    category: "objectives",
    severity: "attention",
    title: "A death narrowed the second-dragon setup",
    summary:
      "You died 38 seconds before the second dragon while the game state was close.",
    evidence: [
      "Death at 16:21",
      "Dragon event at 16:59",
      "Team gold difference at 16:00: -186",
    ],
    time: "16:21–16:59",
    confidence: "medium",
    ruleVersion: "objectives.pre-window-death.v1",
    limitation:
      "The timeline does not establish player intent or team communication.",
  },
];

export const matchup = {
  champion: "Ahri",
  opponent: "Syndra",
  role: "Middle",
  difficulty: "Skill matchup",
  sample: 1842,
  winRate: 50.8,
  adjustedWinRate: 50.2,
  confidence: "high" as const,
  laneDelta: "+86 gold @ 15",
  plans: [
    {
      name: "Safe",
      risk: "Low",
      body: "Preserve health through the first Lost Chapter window and contest push after Syndra spends E.",
    },
    {
      name: "Tempo",
      risk: "Medium",
      body: "Trade the wave for first river movement when your charm and jungler path align.",
    },
    {
      name: "Aggressive",
      risk: "High",
      body: "Threaten an all-in only after Scatter the Weak is visibly unavailable and the wave is not stacked against you.",
    },
  ],
};
