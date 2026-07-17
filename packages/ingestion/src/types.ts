export const NORMALIZED_MATCH_VERSION = "normalized-match-v1.0.0";
export const NORMALIZED_TIMELINE_VERSION = "normalized-timeline-v1.0.0";
export const NORMALIZED_PROFILE_VERSION = "normalized-profile-v1.0.0";
export const RANKED_SOLO_QUEUE_ID = 420;

export const normalizedRoles = [
  "TOP",
  "JUNGLE",
  "MIDDLE",
  "BOTTOM",
  "UTILITY",
  "UNKNOWN",
] as const;
export type NormalizedRole = (typeof normalizedRoles)[number];

export interface NormalizedMatchParticipant {
  participantId: number;
  subjectLookupHash: string;
  teamId: 100 | 200;
  championId: number;
  role: NormalizedRole;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  creepScore: number;
  goldEarned: number;
  visionScore: number;
  damageToChampions: number;
  itemIds: number[];
  perkIds: number[];
}

export interface NormalizedMatch {
  schemaVersion: typeof NORMALIZED_MATCH_VERSION;
  riotMatchId: string;
  platformId: string;
  queueId: typeof RANKED_SOLO_QUEUE_ID;
  gameVersion: string;
  gameStartAt: string;
  gameEndAt: string;
  durationSeconds: number;
  participants: NormalizedMatchParticipant[];
}

export const normalizedTimelineEventTypes = [
  "ITEM_PURCHASED",
  "ITEM_SOLD",
  "ITEM_UNDO",
  "ITEM_DESTROYED",
  "CHAMPION_KILL",
  "WARD_PLACED",
  "WARD_KILL",
  "ELITE_MONSTER_KILL",
  "BUILDING_KILL",
] as const;
export type NormalizedTimelineEventType =
  (typeof normalizedTimelineEventTypes)[number];

export interface NormalizedTimelineEvent {
  eventIndex: number;
  type: NormalizedTimelineEventType;
  timestampMs: number;
  actorParticipantId?: number;
  targetParticipantId?: number;
  assistingParticipantIds: number[];
  itemId?: number;
  beforeItemId?: number;
  afterItemId?: number;
  teamId?: 100 | 200;
  objectiveType?: string;
}

export interface NormalizedItemPath {
  participantId: number;
  purchases: { timestampMs: number; itemId: number }[];
}

export interface NormalizedTimeline {
  schemaVersion: typeof NORMALIZED_TIMELINE_VERSION;
  riotMatchId: string;
  frameIntervalMs: number;
  events: NormalizedTimelineEvent[];
  itemPaths: NormalizedItemPath[];
}

export interface NormalizedAccountIdentity {
  schemaVersion: typeof NORMALIZED_PROFILE_VERSION;
  subjectLookupHash: string;
  currentGameName: string;
  currentTagLine: string;
}

export interface NormalizedSummonerProfile {
  schemaVersion: typeof NORMALIZED_PROFILE_VERSION;
  subjectLookupHash: string;
  profileIconId: number;
  summonerLevel: number;
}

export interface NormalizedRankEntry {
  queueId: typeof RANKED_SOLO_QUEUE_ID;
  tier:
    | "IRON"
    | "BRONZE"
    | "SILVER"
    | "GOLD"
    | "PLATINUM"
    | "EMERALD"
    | "DIAMOND"
    | "MASTER"
    | "GRANDMASTER"
    | "CHALLENGER";
  division?: "I" | "II" | "III" | "IV";
  leaguePoints: number;
  wins: number;
  losses: number;
}

export interface NormalizedMasteryEntry {
  championId: number;
  championLevel: number;
  championPoints: number;
  lastPlayAt: string;
}
