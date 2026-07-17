import {
  NORMALIZED_TIMELINE_VERSION,
  normalizedTimelineEventTypes,
  type NormalizedItemPath,
  type NormalizedTimeline,
  type NormalizedTimelineEvent,
  type NormalizedTimelineEventType,
} from "./types.js";
import { array, integer, record, string } from "./validation.js";

function optionalParticipant(value: unknown): number | undefined {
  return value === undefined || value === null || value === 0
    ? undefined
    : integer(value, "participant reference", 1, 10);
}

function optionalItem(value: unknown): number | undefined {
  return value === undefined || value === null || value === 0
    ? undefined
    : integer(value, "item reference", 1);
}

function actor(event: Record<string, unknown>): number | undefined {
  return optionalParticipant(
    event.participantId ?? event.killerId ?? event.creatorId,
  );
}

function normalizeEvent(
  value: unknown,
  eventIndex: number,
): NormalizedTimelineEvent | undefined {
  const event = record(value, "timeline event");
  const type = string(event.type, "timeline event type", 64);
  if (
    !normalizedTimelineEventTypes.includes(type as NormalizedTimelineEventType)
  ) {
    return undefined;
  }
  const teamValue = event.teamId;
  const teamId = teamValue === 100 || teamValue === 200 ? teamValue : undefined;
  const assistingParticipantIds = Array.isArray(event.assistingParticipantIds)
    ? event.assistingParticipantIds.map((id) =>
        integer(id, "assisting participant", 1, 10),
      )
    : [];
  return {
    eventIndex,
    type: type as NormalizedTimelineEventType,
    timestampMs: integer(event.timestamp, "event timestamp", 0, 86_400_000),
    actorParticipantId: actor(event),
    targetParticipantId: optionalParticipant(event.victimId),
    assistingParticipantIds,
    itemId: optionalItem(event.itemId),
    beforeItemId: optionalItem(event.beforeId),
    afterItemId: optionalItem(event.afterId),
    teamId,
    objectiveType:
      typeof event.monsterType === "string"
        ? event.monsterType.slice(0, 64)
        : typeof event.buildingType === "string"
          ? event.buildingType.slice(0, 64)
          : undefined,
  };
}

function buildItemPaths(
  events: NormalizedTimelineEvent[],
): NormalizedItemPath[] {
  const paths = new Map<number, { timestampMs: number; itemId: number }[]>();
  for (const event of events) {
    if (
      event.type !== "ITEM_PURCHASED" ||
      event.actorParticipantId === undefined ||
      event.itemId === undefined
    ) {
      continue;
    }
    const path = paths.get(event.actorParticipantId) ?? [];
    path.push({ timestampMs: event.timestampMs, itemId: event.itemId });
    paths.set(event.actorParticipantId, path);
  }
  return [...paths.entries()]
    .sort(([left], [right]) => left - right)
    .map(([participantId, purchases]) => ({ participantId, purchases }));
}

export function normalizeMatchTimeline(input: {
  payload: unknown;
  expectedMatchId: string;
}): NormalizedTimeline {
  const root = record(input.payload, "timeline payload");
  const metadata = record(root.metadata, "timeline metadata");
  const info = record(root.info, "timeline info");
  const riotMatchId = string(metadata.matchId, "metadata.matchId", 64);
  if (riotMatchId !== input.expectedMatchId) {
    throw new Error("Timeline response ID does not match the requested ID.");
  }
  let eventIndex = 0;
  const events: NormalizedTimelineEvent[] = [];
  for (const frameValue of array(info.frames, "timeline frames")) {
    const frame = record(frameValue, "timeline frame");
    for (const eventValue of array(frame.events, "timeline frame events")) {
      const normalized = normalizeEvent(eventValue, eventIndex);
      eventIndex += 1;
      if (normalized) events.push(normalized);
    }
  }
  return {
    schemaVersion: NORMALIZED_TIMELINE_VERSION,
    riotMatchId,
    frameIntervalMs: integer(info.frameInterval, "frameInterval", 1, 120_000),
    events,
    itemPaths: buildItemPaths(events),
  };
}
