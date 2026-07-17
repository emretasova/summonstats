import { RIOT_INGESTION_METHOD_VERSION } from "@summonstats/contracts";
import type { Platform } from "@summonstats/contracts/platform";
import {
  normalizeAccountIdentity,
  normalizeChampionMasteries,
  normalizeMatchTimeline,
  normalizeRankedSoloEntries,
  normalizeRankedSoloMatch,
  normalizeSummonerProfile,
  type NormalizedAccountIdentity,
  type NormalizedMasteryEntry,
  type NormalizedMatch,
  type NormalizedRankEntry,
  type NormalizedSummonerProfile,
  type NormalizedTimeline,
} from "@summonstats/ingestion";
import type {
  BuildRiotUrlInput,
  RiotEndpointKey,
} from "@summonstats/riot-api-client";
import { resolveDataDragonVersion } from "@summonstats/static-data";
import {
  getRegionalCluster,
  riotEndpointRegistry,
} from "@summonstats/riot-api-client";
import type {
  ProtectedRestrictedIdentity,
  RestrictedIdentityProtector,
} from "@summonstats/privacy";

export const RIOT_INGESTION_VERSION = RIOT_INGESTION_METHOD_VERSION;

export interface RiotIngestionSource {
  request(input: BuildRiotUrlInput): Promise<unknown>;
}

export interface RiotRawCapturePort {
  capture(input: {
    endpoint: RiotEndpointKey;
    route: string;
    sourceRef: string;
    payload: unknown;
    capturedAt: Date;
  }): Promise<{ sourceObjectRef: string }>;
}

export interface RiotIngestionRepository {
  isSuppressed(subjectLookupHash: string): Promise<boolean>;
  persistPlayerRefresh(input: {
    platform: Platform;
    identity: NormalizedAccountIdentity;
    summoner: NormalizedSummonerProfile;
    ranks: NormalizedRankEntry[];
    masteries: NormalizedMasteryEntry[];
    protectedPuuid: ProtectedRestrictedIdentity;
    sourceObjectRefs: string[];
    observedAt: Date;
  }): Promise<{ playerRef: string }>;
  persistRankedMatch(input: {
    playerRef: string;
    match: NormalizedMatch;
    timeline: NormalizedTimeline;
    protectedMatchId: ProtectedRestrictedIdentity;
    dataDragonVersion: string | null;
    sourceObjectRefs: string[];
  }): Promise<"inserted" | "duplicate">;
}

export interface RiotNormalizationPort {
  account(payload: unknown): NormalizedAccountIdentity;
  summoner(payload: unknown): NormalizedSummonerProfile;
  ranks(payload: unknown): NormalizedRankEntry[];
  masteries(payload: unknown): NormalizedMasteryEntry[];
  match(payload: unknown, expectedMatchId: string): NormalizedMatch;
  timeline(payload: unknown, expectedMatchId: string): NormalizedTimeline;
  restrictedPuuid(payload: unknown): string;
}

function restrictedString(
  payload: unknown,
  field: string,
  maximum: number,
): string {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Riot source response must be an object.");
  }
  const value = (payload as Record<string, unknown>)[field];
  if (typeof value !== "string" || value.length < 1 || value.length > maximum) {
    throw new Error(
      "Riot source response omitted a required restricted field.",
    );
  }
  return value;
}

export function createRiotNormalizationPort(
  subjectLookup: (puuid: string) => string,
): RiotNormalizationPort {
  return {
    account: (payload) => normalizeAccountIdentity({ payload, subjectLookup }),
    summoner: (payload) => normalizeSummonerProfile({ payload, subjectLookup }),
    ranks: normalizeRankedSoloEntries,
    masteries: normalizeChampionMasteries,
    match: (payload, expectedMatchId) =>
      normalizeRankedSoloMatch({ payload, expectedMatchId, subjectLookup }),
    timeline: (payload, expectedMatchId) =>
      normalizeMatchTimeline({ payload, expectedMatchId }),
    restrictedPuuid: (payload) => restrictedString(payload, "puuid", 128),
  };
}

function routeForEndpoint(input: BuildRiotUrlInput): string {
  return riotEndpointRegistry[input.endpoint].routeKind === "platform"
    ? input.platform
    : getRegionalCluster(input.platform);
}

async function requestAndCapture(input: {
  source: RiotIngestionSource;
  raw: RiotRawCapturePort;
  request: BuildRiotUrlInput;
  sourceRef: string;
  capturedAt: Date;
}) {
  const payload = await input.source.request(input.request);
  const receipt = await input.raw.capture({
    endpoint: input.request.endpoint,
    route: routeForEndpoint(input.request),
    sourceRef: input.sourceRef,
    payload,
    capturedAt: input.capturedAt,
  });
  return { payload, sourceObjectRef: receipt.sourceObjectRef };
}

export interface PlayerRefreshIngestionInput {
  platform: Platform;
  gameName: string;
  tagLine: string;
  matchCount?: number;
  dataDragonVersion?: string | null;
  dataDragonVersions?: readonly string[];
}

export function createRiotPlayerRefreshProcessor(deps: {
  source: RiotIngestionSource;
  raw: RiotRawCapturePort;
  repository: RiotIngestionRepository;
  normalizer: RiotNormalizationPort;
  identityProtector: RestrictedIdentityProtector;
  now?: () => Date;
}) {
  return async function processPlayerRefresh(
    input: PlayerRefreshIngestionInput,
  ) {
    const matchCount = input.matchCount ?? 20;
    if (!Number.isInteger(matchCount) || matchCount < 1 || matchCount > 100) {
      throw new Error("Match refresh count must be between 1 and 100.");
    }
    const observedAt = deps.now?.() ?? new Date();
    const accountRequest: BuildRiotUrlInput = {
      endpoint: "accountByRiotId",
      platform: input.platform,
      path: { gameName: input.gameName, tagLine: input.tagLine },
    };
    const accountPayload = await deps.source.request(accountRequest);
    const identity = deps.normalizer.account(accountPayload);
    if (await deps.repository.isSuppressed(identity.subjectLookupHash)) {
      throw new Error("Riot subject is suppressed.");
    }
    const puuid = deps.normalizer.restrictedPuuid(accountPayload);
    const accountSource = await deps.raw.capture({
      endpoint: accountRequest.endpoint,
      route: routeForEndpoint(accountRequest),
      sourceRef: `${input.platform}:account-current`,
      payload: accountPayload,
      capturedAt: observedAt,
    });

    const summonerSource = await requestAndCapture({
      source: deps.source,
      raw: deps.raw,
      request: {
        endpoint: "summonerByPuuid",
        platform: input.platform,
        path: { puuid },
      },
      sourceRef: `${input.platform}:summoner-current`,
      capturedAt: observedAt,
    });
    const summoner = deps.normalizer.summoner(summonerSource.payload);
    if (summoner.subjectLookupHash !== identity.subjectLookupHash) {
      throw new Error("Riot account and summoner identity do not match.");
    }
    const [rankSource, masterySource, matchIdsSource] = await Promise.all([
      requestAndCapture({
        source: deps.source,
        raw: deps.raw,
        request: {
          endpoint: "leagueEntriesByPuuid",
          platform: input.platform,
          path: { puuid },
        },
        sourceRef: `${input.platform}:rank-current`,
        capturedAt: observedAt,
      }),
      requestAndCapture({
        source: deps.source,
        raw: deps.raw,
        request: {
          endpoint: "championMasteriesByPuuid",
          platform: input.platform,
          path: { puuid },
        },
        sourceRef: `${input.platform}:mastery-current`,
        capturedAt: observedAt,
      }),
      requestAndCapture({
        source: deps.source,
        raw: deps.raw,
        request: {
          endpoint: "matchIdsByPuuid",
          platform: input.platform,
          path: { puuid },
          query: { queue: 420, start: 0, count: matchCount },
        },
        sourceRef: `${input.platform}:matches:${String(matchCount)}`,
        capturedAt: observedAt,
      }),
    ]);
    const ranks = deps.normalizer.ranks(rankSource.payload);
    const masteries = deps.normalizer.masteries(masterySource.payload);
    if (
      !Array.isArray(matchIdsSource.payload) ||
      matchIdsSource.payload.length > matchCount ||
      matchIdsSource.payload.some(
        (value) => typeof value !== "string" || value.length > 64,
      )
    ) {
      throw new Error("Riot match ID response is invalid.");
    }
    const matchIds = matchIdsSource.payload as string[];
    if (new Set(matchIds).size !== matchIds.length) {
      throw new Error("Riot match ID response contains duplicates.");
    }
    const player = await deps.repository.persistPlayerRefresh({
      platform: input.platform,
      identity,
      summoner,
      ranks,
      masteries,
      protectedPuuid: deps.identityProtector.protect("puuid", puuid),
      sourceObjectRefs: [
        accountSource.sourceObjectRef,
        summonerSource.sourceObjectRef,
        rankSource.sourceObjectRef,
        masterySource.sourceObjectRef,
        matchIdsSource.sourceObjectRef,
      ],
      observedAt,
    });

    let insertedMatches = 0;
    let duplicateMatches = 0;
    for (const matchId of matchIds) {
      const [matchSource, timelineSource] = await Promise.all([
        requestAndCapture({
          source: deps.source,
          raw: deps.raw,
          request: {
            endpoint: "matchById",
            platform: input.platform,
            path: { matchId },
          },
          sourceRef: matchId,
          capturedAt: observedAt,
        }),
        requestAndCapture({
          source: deps.source,
          raw: deps.raw,
          request: {
            endpoint: "timelineByMatchId",
            platform: input.platform,
            path: { matchId },
          },
          sourceRef: matchId,
          capturedAt: observedAt,
        }),
      ]);
      const normalizedMatch = deps.normalizer.match(
        matchSource.payload,
        matchId,
      );
      const selectedDataDragonVersion =
        input.dataDragonVersion ??
        resolveDataDragonVersion(
          normalizedMatch.gameVersion,
          input.dataDragonVersions ?? [],
        );
      const result = await deps.repository.persistRankedMatch({
        playerRef: player.playerRef,
        match: normalizedMatch,
        timeline: deps.normalizer.timeline(timelineSource.payload, matchId),
        protectedMatchId: deps.identityProtector.protect("match_id", matchId),
        dataDragonVersion: selectedDataDragonVersion,
        sourceObjectRefs: [
          matchSource.sourceObjectRef,
          timelineSource.sourceObjectRef,
        ],
      });
      if (result === "inserted") insertedMatches += 1;
      else duplicateMatches += 1;
    }

    return {
      playerRef: player.playerRef,
      requestedMatches: matchIds.length,
      insertedMatches,
      duplicateMatches,
      methodVersion: RIOT_INGESTION_VERSION,
    };
  };
}
