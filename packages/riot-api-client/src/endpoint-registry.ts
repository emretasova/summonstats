import type { Platform } from "@summonstats/contracts/platform";

import { getRegionalCluster, type RegionalCluster } from "./routing.js";

export const RIOT_ENDPOINT_REGISTRY_VERSION = "riot-endpoints-2026-07-16-puuid";
export const RIOT_ENDPOINT_REFERENCE = "https://developer.riotgames.com/apis";

export type RiotEndpointKey =
  | "accountByRiotId"
  | "accountByPuuid"
  | "summonerByPuuid"
  | "leagueEntriesByPuuid"
  | "championMasteriesByPuuid"
  | "matchIdsByPuuid"
  | "matchById"
  | "timelineByMatchId";

export interface RiotEndpointDefinition {
  key: RiotEndpointKey;
  family:
    | "account-v1"
    | "summoner-v4"
    | "league-v4"
    | "champion-mastery-v4"
    | "match-v5";
  routeKind: "platform" | "regional";
  method: "GET";
  pathTemplate: string;
  allowedQuery: readonly string[];
  officialReference: string;
  verifiedAt: "2026-07-16";
}

const endpoint = (
  definition: Omit<
    RiotEndpointDefinition,
    "method" | "officialReference" | "verifiedAt"
  >,
): RiotEndpointDefinition => ({
  ...definition,
  method: "GET",
  officialReference: `${RIOT_ENDPOINT_REFERENCE}#${definition.family}`,
  verifiedAt: "2026-07-16",
});

export const riotEndpointRegistry: Readonly<
  Record<RiotEndpointKey, RiotEndpointDefinition>
> = {
  accountByRiotId: endpoint({
    key: "accountByRiotId",
    family: "account-v1",
    routeKind: "regional",
    pathTemplate: "/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}",
    allowedQuery: [],
  }),
  accountByPuuid: endpoint({
    key: "accountByPuuid",
    family: "account-v1",
    routeKind: "regional",
    pathTemplate: "/riot/account/v1/accounts/by-puuid/{puuid}",
    allowedQuery: [],
  }),
  summonerByPuuid: endpoint({
    key: "summonerByPuuid",
    family: "summoner-v4",
    routeKind: "platform",
    pathTemplate: "/lol/summoner/v4/summoners/by-puuid/{puuid}",
    allowedQuery: [],
  }),
  leagueEntriesByPuuid: endpoint({
    key: "leagueEntriesByPuuid",
    family: "league-v4",
    routeKind: "platform",
    pathTemplate: "/lol/league/v4/entries/by-puuid/{puuid}",
    allowedQuery: [],
  }),
  championMasteriesByPuuid: endpoint({
    key: "championMasteriesByPuuid",
    family: "champion-mastery-v4",
    routeKind: "platform",
    pathTemplate:
      "/lol/champion-mastery/v4/champion-masteries/by-puuid/{puuid}",
    allowedQuery: [],
  }),
  matchIdsByPuuid: endpoint({
    key: "matchIdsByPuuid",
    family: "match-v5",
    routeKind: "regional",
    pathTemplate: "/lol/match/v5/matches/by-puuid/{puuid}/ids",
    allowedQuery: ["startTime", "endTime", "queue", "type", "start", "count"],
  }),
  matchById: endpoint({
    key: "matchById",
    family: "match-v5",
    routeKind: "regional",
    pathTemplate: "/lol/match/v5/matches/{matchId}",
    allowedQuery: [],
  }),
  timelineByMatchId: endpoint({
    key: "timelineByMatchId",
    family: "match-v5",
    routeKind: "regional",
    pathTemplate: "/lol/match/v5/matches/{matchId}/timeline",
    allowedQuery: [],
  }),
};

export interface BuildRiotUrlInput {
  endpoint: RiotEndpointKey;
  platform: Platform;
  path: Record<string, string>;
  query?: Record<string, string | number | undefined>;
}

function routeHost(
  kind: RiotEndpointDefinition["routeKind"],
  platform: Platform,
): string {
  const route: Platform | RegionalCluster =
    kind === "platform" ? platform : getRegionalCluster(platform);
  return `${route.toLowerCase()}.api.riotgames.com`;
}

export function buildRiotRequestUrl(input: BuildRiotUrlInput): URL {
  const definition = riotEndpointRegistry[input.endpoint];
  const used = new Set<string>();
  const pathname = definition.pathTemplate.replace(
    /\{([A-Za-z][A-Za-z0-9]*)\}/g,
    (_, name: string) => {
      const value = input.path[name];
      if (!value || value.length > 256) {
        throw new Error(`Missing or invalid Riot path parameter: ${name}.`);
      }
      used.add(name);
      return encodeURIComponent(value);
    },
  );
  const supplied = Object.keys(input.path);
  if (supplied.some((name) => !used.has(name))) {
    throw new Error("Unexpected Riot path parameter.");
  }

  const url = new URL(
    `https://${routeHost(definition.routeKind, input.platform)}${pathname}`,
  );
  for (const [name, value] of Object.entries(input.query ?? {})) {
    if (!definition.allowedQuery.includes(name)) {
      throw new Error(`Query parameter is not allowed for ${input.endpoint}.`);
    }
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  return url;
}
