import type {
  PlayerResolveAccepted,
  PlayerResolveRequest,
} from "@summonstats/contracts";

export interface PlayerResolutionQueue {
  enqueue(input: PlayerResolveRequest): Promise<PlayerResolveAccepted>;
}

export class RealDataUnavailableError extends Error {
  constructor() {
    super(
      "Real Riot data ingestion is disabled until approved credentials are configured.",
    );
    this.name = "RealDataUnavailableError";
  }
}

export const disabledPlayerResolutionQueue: PlayerResolutionQueue = {
  enqueue() {
    return Promise.reject(new RealDataUnavailableError());
  },
};
