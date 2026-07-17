import { platforms, type Platform } from "@summonstats/contracts";

export const regionalClusters = ["AMERICAS", "ASIA", "EUROPE", "SEA"] as const;
export type RegionalCluster = (typeof regionalClusters)[number];

export const platformToRegionalCluster = {
  BR1: "AMERICAS",
  EUN1: "EUROPE",
  EUW1: "EUROPE",
  JP1: "ASIA",
  KR: "ASIA",
  LA1: "AMERICAS",
  LA2: "AMERICAS",
  NA1: "AMERICAS",
  OC1: "SEA",
  TR1: "EUROPE",
  RU: "EUROPE",
  PH2: "SEA",
  SG2: "SEA",
  TH2: "SEA",
  TW2: "SEA",
  VN2: "SEA",
} as const satisfies Record<Platform, RegionalCluster>;

export const waveOnePlatforms = [
  "EUW1",
  "KR",
  "TR1",
  "NA1",
] as const satisfies readonly Platform[];

export type RiotService =
  | "account-v1"
  | "champion-mastery-v4"
  | "league-v4"
  | "match-v5"
  | "summoner-v4";

export type RouteKind = "platform" | "regional";

export const serviceRouteKinds = {
  "account-v1": "regional",
  "champion-mastery-v4": "platform",
  "league-v4": "platform",
  "match-v5": "regional",
  "summoner-v4": "platform",
} as const satisfies Record<RiotService, RouteKind>;

export function getRegionalCluster(platform: Platform): RegionalCluster {
  return platformToRegionalCluster[platform];
}

export function getPlatformBaseUrl(platform: Platform): string {
  return `https://${platform.toLowerCase()}.api.riotgames.com`;
}

export function getRegionalBaseUrl(cluster: RegionalCluster): string {
  return `https://${cluster.toLowerCase()}.api.riotgames.com`;
}

export function getServiceBaseUrl(
  service: RiotService,
  platform: Platform,
): string {
  return serviceRouteKinds[service] === "platform"
    ? getPlatformBaseUrl(platform)
    : getRegionalBaseUrl(getRegionalCluster(platform));
}

export function getRoutingSummary() {
  return {
    supportedPlatforms: [...platforms],
    waveOnePlatforms: [...waveOnePlatforms],
    regionalClusters: [...regionalClusters],
  };
}
