import type {
  ChampionRoleStatistics,
  MatchDetail,
  MatchupAggregate,
  PlayerMatchList,
  PlayerRefreshAccepted,
  SpecialistBoard,
  SpecialistProfile,
} from "@summonstats/contracts";
import type { Platform } from "@summonstats/contracts/platform";

import { RealDataUnavailableError } from "./resolution.js";

type PublicRole = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";

export interface PublicAnalyticsReadStore {
  listPlayerMatches(input: {
    playerId: string;
    cursor?: string;
    count: number;
  }): Promise<PlayerMatchList>;
  getMatch(matchId: string): Promise<MatchDetail>;
  getChampionRole(input: {
    championId: number;
    role: PublicRole;
  }): Promise<ChampionRoleStatistics>;
  getMatchup(input: {
    championId: number;
    opponentChampionId: number;
    role: PublicRole;
  }): Promise<MatchupAggregate>;
  listSpecialists(input: {
    championId?: number;
    role?: PublicRole;
    platform?: Platform;
    cursor?: string;
    count: number;
  }): Promise<SpecialistBoard>;
  getSpecialist(playerId: string): Promise<SpecialistProfile>;
}

export interface PlayerRefreshQueue {
  enqueue(playerId: string): Promise<PlayerRefreshAccepted>;
}

export class PublicAnalyticsNotFoundError extends Error {
  constructor(
    readonly resource: "match" | "champion_role" | "matchup" | "specialist",
  ) {
    super("Public analytics resource was not found.");
    this.name = "PublicAnalyticsNotFoundError";
  }
}

function unavailable(): Promise<never> {
  return Promise.reject(new RealDataUnavailableError());
}

export const disabledPublicAnalyticsReadStore: PublicAnalyticsReadStore = {
  listPlayerMatches: unavailable,
  getMatch: unavailable,
  getChampionRole: unavailable,
  getMatchup: unavailable,
  listSpecialists: unavailable,
  getSpecialist: unavailable,
};

export const disabledPlayerRefreshQueue: PlayerRefreshQueue = {
  enqueue: unavailable,
};
