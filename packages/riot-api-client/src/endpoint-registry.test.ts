import { describe, expect, it } from "vitest";

import {
  buildRiotRequestUrl,
  riotEndpointRegistry,
} from "./endpoint-registry.js";

describe("Riot endpoint registry", () => {
  it("records every approved MVP endpoint with review evidence", () => {
    expect(Object.keys(riotEndpointRegistry)).toHaveLength(8);
    for (const definition of Object.values(riotEndpointRegistry)) {
      expect(definition.method).toBe("GET");
      expect(definition.officialReference).toMatch(
        /^https:\/\/developer\.riotgames\.com\/apis#/,
      );
      expect(definition.verifiedAt).toBe("2026-07-16");
    }
  });

  it("routes platform and regional endpoints and encodes path state", () => {
    expect(
      buildRiotRequestUrl({
        endpoint: "summonerByPuuid",
        platform: "TR1",
        path: { puuid: "a/b c" },
      }).href,
    ).toBe(
      "https://tr1.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/a%2Fb%20c",
    );
    expect(
      buildRiotRequestUrl({
        endpoint: "matchIdsByPuuid",
        platform: "EUW1",
        path: { puuid: "opaque" },
        query: { queue: 420, start: 0, count: 100 },
      }).href,
    ).toBe(
      "https://europe.api.riotgames.com/lol/match/v5/matches/by-puuid/opaque/ids?queue=420&start=0&count=100",
    );
    expect(
      buildRiotRequestUrl({
        endpoint: "leagueEntriesByPuuid",
        platform: "EUW1",
        path: { puuid: "opaque" },
      }).href,
    ).toBe(
      "https://euw1.api.riotgames.com/lol/league/v4/entries/by-puuid/opaque",
    );
  });

  it("rejects missing, extra, and unapproved query parameters", () => {
    expect(() =>
      buildRiotRequestUrl({
        endpoint: "matchById",
        platform: "NA1",
        path: {},
      }),
    ).toThrow(/matchId/);
    expect(() =>
      buildRiotRequestUrl({
        endpoint: "matchById",
        platform: "NA1",
        path: { matchId: "NA1_1", puuid: "extra" },
      }),
    ).toThrow(/Unexpected/);
    expect(() =>
      buildRiotRequestUrl({
        endpoint: "matchById",
        platform: "NA1",
        path: { matchId: "NA1_1" },
        query: { api_key: "forbidden" },
      }),
    ).toThrow(/not allowed/);
  });
});
