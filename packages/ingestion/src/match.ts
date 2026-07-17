import {
  NORMALIZED_MATCH_VERSION,
  normalizedRoles,
  RANKED_SOLO_QUEUE_ID,
  type NormalizedMatch,
  type NormalizedMatchParticipant,
  type NormalizedRole,
} from "./types.js";
import {
  array,
  boolean,
  integer,
  lookupHash,
  record,
  string,
} from "./validation.js";

export class UnsupportedRiotQueueError extends Error {
  constructor(readonly queueId: number) {
    super("Only Ranked Solo/Duo queue 420 can be normalized.");
    this.name = "UnsupportedRiotQueueError";
  }
}

function role(value: unknown): NormalizedRole {
  const normalized = value === "" ? "UNKNOWN" : value;
  return normalizedRoles.includes(normalized as NormalizedRole)
    ? (normalized as NormalizedRole)
    : "UNKNOWN";
}

function idsFromSlots(participant: Record<string, unknown>, prefix: string) {
  const ids: number[] = [];
  for (let index = 0; index <= 6; index += 1) {
    const id = integer(
      participant[`${prefix}${String(index)}`],
      `${prefix}${String(index)}`,
    );
    if (id > 0) ids.push(id);
  }
  return ids;
}

function perkIds(value: unknown): number[] {
  const perks = record(value, "participant.perks");
  const styles = array(perks.styles, "participant.perks.styles");
  const ids: number[] = [];
  for (const styleValue of styles) {
    const style = record(styleValue, "perk style");
    for (const selectionValue of array(style.selections, "perk selections")) {
      const selection = record(selectionValue, "perk selection");
      ids.push(integer(selection.perk, "perk id", 1));
    }
  }
  const statPerks = record(perks.statPerks, "participant.perks.statPerks");
  ids.push(
    integer(statPerks.defense, "defense perk", 1),
    integer(statPerks.flex, "flex perk", 1),
    integer(statPerks.offense, "offense perk", 1),
  );
  return ids;
}

function normalizeParticipant(
  value: unknown,
  subjectLookup: (puuid: string) => string,
): NormalizedMatchParticipant {
  const participant = record(value, "match participant");
  const teamId = integer(participant.teamId, "teamId", 100, 200);
  if (teamId !== 100 && teamId !== 200) {
    throw new Error("Match participant team must be 100 or 200.");
  }
  return {
    participantId: integer(participant.participantId, "participantId", 1, 10),
    subjectLookupHash: lookupHash(participant.puuid, subjectLookup),
    teamId,
    championId: integer(participant.championId, "championId", 1),
    role: role(participant.teamPosition),
    win: boolean(participant.win, "win"),
    kills: integer(participant.kills, "kills"),
    deaths: integer(participant.deaths, "deaths"),
    assists: integer(participant.assists, "assists"),
    creepScore:
      integer(participant.totalMinionsKilled, "totalMinionsKilled") +
      integer(participant.neutralMinionsKilled, "neutralMinionsKilled"),
    goldEarned: integer(participant.goldEarned, "goldEarned"),
    visionScore: integer(participant.visionScore, "visionScore"),
    damageToChampions: integer(
      participant.totalDamageDealtToChampions,
      "totalDamageDealtToChampions",
    ),
    itemIds: idsFromSlots(participant, "item"),
    perkIds: perkIds(participant.perks),
  };
}

export function normalizeRankedSoloMatch(input: {
  payload: unknown;
  expectedMatchId: string;
  subjectLookup: (puuid: string) => string;
}): NormalizedMatch {
  const root = record(input.payload, "match payload");
  const metadata = record(root.metadata, "match metadata");
  const info = record(root.info, "match info");
  const riotMatchId = string(metadata.matchId, "metadata.matchId", 64);
  if (riotMatchId !== input.expectedMatchId) {
    throw new Error("Match response ID does not match the requested ID.");
  }
  const queueId = integer(info.queueId, "queueId");
  if (queueId !== RANKED_SOLO_QUEUE_ID) {
    throw new UnsupportedRiotQueueError(queueId);
  }
  const gameStartTimestamp = integer(
    info.gameStartTimestamp ?? info.gameCreation,
    "gameStartTimestamp",
    1,
  );
  const durationSeconds = integer(info.gameDuration, "gameDuration", 1, 86_400);
  const gameEndTimestamp = integer(
    info.gameEndTimestamp ?? gameStartTimestamp + durationSeconds * 1000,
    "gameEndTimestamp",
    gameStartTimestamp,
  );
  const participants = array(info.participants, "match participants").map(
    (participant) => normalizeParticipant(participant, input.subjectLookup),
  );
  if (participants.length !== 10) {
    throw new Error("Ranked Solo/Duo match must contain ten participants.");
  }
  if (new Set(participants.map((item) => item.participantId)).size !== 10) {
    throw new Error("Participant IDs must be unique.");
  }
  return {
    schemaVersion: NORMALIZED_MATCH_VERSION,
    riotMatchId,
    platformId: string(info.platformId, "platformId", 8).toUpperCase(),
    queueId: RANKED_SOLO_QUEUE_ID,
    gameVersion: string(info.gameVersion, "gameVersion", 64),
    gameStartAt: new Date(gameStartTimestamp).toISOString(),
    gameEndAt: new Date(gameEndTimestamp).toISOString(),
    durationSeconds,
    participants,
  };
}
