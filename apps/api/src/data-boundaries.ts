import type { PlayerSummary, RefreshJobStatus } from "@summonstats/contracts";

import { RealDataUnavailableError } from "./resolution.js";

export interface PlayerReadStore {
  getByPublicId(playerId: string): Promise<PlayerSummary>;
}

export interface RefreshJobReadStore {
  getByStatusId(statusId: string): Promise<RefreshJobStatus>;
}

export class PublicResourceNotFoundError extends Error {
  constructor(readonly resource: "player" | "refresh_job") {
    super(`${resource} was not found.`);
    this.name = "PublicResourceNotFoundError";
  }
}

export const disabledPlayerReadStore: PlayerReadStore = {
  getByPublicId() {
    return Promise.reject(new RealDataUnavailableError());
  },
};

export const disabledRefreshJobReadStore: RefreshJobReadStore = {
  getByStatusId() {
    return Promise.reject(new RealDataUnavailableError());
  },
};
