import "server-only";

import { FormatRegistry, type Static, type TSchema } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";
import {
  ChampionRoleStatisticsSchema,
  MatchDetailSchema,
  MatchupAggregateSchema,
  PlayerMatchListSchema,
  PlayerResolveAcceptedSchema,
  PlayerResolveRequestSchema,
  PlayerSummarySchema,
  RefreshJobStatusSchema,
  SpecialistBoardSchema,
  SpecialistProfileSchema,
  type Platform,
} from "@summonstats/contracts";

import { readLocalRiotWebConfig } from "./local-riot-config";

export { readLocalRiotWebConfig } from "./local-riot-config";

if (!FormatRegistry.Has("date-time")) {
  FormatRegistry.Set("date-time", (value) => !Number.isNaN(Date.parse(value)));
}

export class LocalRiotApiError extends Error {
  constructor(
    readonly status: number,
    readonly safeCode: string,
  ) {
    super(safeCode);
    this.name = "LocalRiotApiError";
  }
}

async function request<Schema extends TSchema>(
  path: string,
  schema: Schema,
  init?: RequestInit,
): Promise<Static<Schema>> {
  const config = readLocalRiotWebConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new LocalRiotApiError(503, "local_api_unavailable");
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    let code = "request_failed";
    try {
      const payload = (await response.json()) as { code?: unknown };
      if (typeof payload.code === "string") code = payload.code;
    } catch {
      // Never surface an upstream body in the local UI.
    }
    throw new LocalRiotApiError(response.status, code);
  }
  const payload = (await response.json()) as unknown;
  if (!Value.Check(schema, payload)) {
    throw new LocalRiotApiError(502, "local_api_contract_mismatch");
  }
  return payload;
}

export function resolveLocalPlayer(payload: unknown) {
  if (!Value.Check(PlayerResolveRequestSchema, payload)) {
    throw new Error("Platform, game name, or tag line is invalid.");
  }
  return request("/v1/players/resolve", PlayerResolveAcceptedSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getLocalRefreshStatus(statusId: string) {
  return request(
    `/v1/refresh-jobs/${encodeURIComponent(statusId)}`,
    RefreshJobStatusSchema,
  );
}

export function getLocalPlayer(playerId: string) {
  return request(
    `/v1/players/${encodeURIComponent(playerId)}`,
    PlayerSummarySchema,
  );
}

export function getLocalPlayerMatches(
  playerId: string,
  options: { count?: number; cursor?: string } = {},
) {
  const query = new URLSearchParams({ count: String(options.count ?? 20) });
  if (options.cursor) query.set("cursor", options.cursor);
  return request(
    `/v1/players/${encodeURIComponent(playerId)}/matches?${query.toString()}`,
    PlayerMatchListSchema,
  );
}

export function getLocalMatch(matchId: string) {
  return request(
    `/v1/matches/${encodeURIComponent(matchId)}`,
    MatchDetailSchema,
  );
}

export type LocalPublicRole =
  "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";

export function getLocalChampionRole(
  championId: number,
  role: LocalPublicRole,
) {
  return request(
    `/v1/champions/${championId}/roles/${role}`,
    ChampionRoleStatisticsSchema,
  );
}

export function getLocalMatchup(
  championId: number,
  role: LocalPublicRole,
  opponentChampionId: number,
) {
  return request(
    `/v1/matchups/${championId}/${role}/${opponentChampionId}`,
    MatchupAggregateSchema,
  );
}

export type LocalSpecialistFilters = {
  championId?: number;
  role?: LocalPublicRole;
  platform?: Platform;
  cursor?: string;
  count?: number;
};

export function getLocalSpecialists(filters: LocalSpecialistFilters = {}) {
  const query = new URLSearchParams();
  if (filters.championId !== undefined)
    query.set("championId", String(filters.championId));
  if (filters.role !== undefined) query.set("role", filters.role);
  if (filters.platform !== undefined) query.set("platform", filters.platform);
  if (filters.cursor !== undefined) query.set("cursor", filters.cursor);
  query.set("count", String(filters.count ?? 50));
  return request(`/v1/specialists?${query.toString()}`, SpecialistBoardSchema);
}

export function getLocalSpecialist(playerId: string) {
  return request(
    `/v1/specialists/${encodeURIComponent(playerId)}`,
    SpecialistProfileSchema,
  );
}
