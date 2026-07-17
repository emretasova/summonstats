import { describe, expect, it, vi } from "vitest";

import {
  createRiotPlayerRefreshProcessor,
  type RiotNormalizationPort,
} from "./riot-ingestion.js";
import type { RestrictedIdentityProtector } from "@summonstats/privacy";

const hash = "a".repeat(64);

function normalizer(): RiotNormalizationPort {
  return {
    account: () => ({
      schemaVersion: "normalized-profile-v1.0.0",
      subjectLookupHash: hash,
      currentGameName: "Fixture Player",
      currentTagLine: "EUW",
    }),
    summoner: () => ({
      schemaVersion: "normalized-profile-v1.0.0",
      subjectLookupHash: hash,
      profileIconId: 1,
      summonerLevel: 100,
    }),
    ranks: () => [],
    masteries: () => [],
    match: (_payload, matchId) => ({
      schemaVersion: "normalized-match-v1.0.0",
      riotMatchId: matchId,
      platformId: "EUW1",
      queueId: 420,
      gameVersion: "16.9.1",
      gameStartAt: "2026-07-16T00:00:00.000Z",
      gameEndAt: "2026-07-16T00:30:00.000Z",
      durationSeconds: 1800,
      participants: [],
    }),
    timeline: (_payload, matchId) => ({
      schemaVersion: "normalized-timeline-v1.0.0",
      riotMatchId: matchId,
      frameIntervalMs: 60_000,
      events: [],
      itemPaths: [],
    }),
    restrictedPuuid: () => "TRANSIENT-PUUID",
  };
}

function setup(options: { suppressed?: boolean } = {}) {
  const identityProtector: RestrictedIdentityProtector = {
    lookup: () => hash,
    protect: (domain) => ({
      ciphertext: `ciphertext:${domain}`,
      lookupHash: hash,
      keyVersion: 1,
    }),
    decrypt: () => {
      throw new Error("not used in ingestion");
    },
  };
  const source = {
    request: vi.fn((input: { endpoint: string }) => {
      if (input.endpoint === "accountByRiotId") {
        return Promise.resolve({ puuid: "TRANSIENT-PUUID" });
      }
      if (input.endpoint === "matchIdsByPuuid") {
        return Promise.resolve(["EUW1_TEST_1", "EUW1_TEST_2"]);
      }
      return Promise.resolve({ fixture: true });
    }),
  };
  const raw = {
    capture: vi.fn((input: { endpoint: string; sourceRef: string }) =>
      Promise.resolve({
        sourceObjectRef: `src:${input.endpoint}:${input.sourceRef}`,
      }),
    ),
  };
  const repository = {
    isSuppressed: vi.fn(() => Promise.resolve(options.suppressed ?? false)),
    persistPlayerRefresh: vi.fn(() =>
      Promise.resolve({ playerRef: "ply_test-player-ref" }),
    ),
    persistRankedMatch: vi
      .fn()
      .mockResolvedValueOnce("inserted")
      .mockResolvedValueOnce("duplicate"),
  };
  const process = createRiotPlayerRefreshProcessor({
    source,
    raw,
    repository,
    normalizer: normalizer(),
    identityProtector,
    now: () => new Date("2026-07-16T00:00:00.000Z"),
  });
  return { process, source, raw, repository };
}

describe("Riot player refresh processor", () => {
  it("captures sources, requests queue 420, and persists idempotent normalized matches", async () => {
    const { process, source, raw, repository } = setup();
    await expect(
      process({
        platform: "EUW1",
        gameName: "Fixture Player",
        tagLine: "EUW",
        matchCount: 2,
        dataDragonVersion: "16.9.1",
      }),
    ).resolves.toEqual({
      playerRef: "ply_test-player-ref",
      requestedMatches: 2,
      insertedMatches: 1,
      duplicateMatches: 1,
      methodVersion: "riot-ingestion-v1.2.0",
    });
    expect(source.request).toHaveBeenCalledWith(
      expect.objectContaining({
        endpoint: "leagueEntriesByPuuid",
        path: { puuid: "TRANSIENT-PUUID" },
      }),
    );
    expect(source.request).toHaveBeenCalledWith(
      expect.objectContaining({
        endpoint: "matchIdsByPuuid",
        query: { queue: 420, start: 0, count: 2 },
      }),
    );
    expect(raw.capture).toHaveBeenCalledTimes(9);
    expect(repository.persistRankedMatch).toHaveBeenCalledTimes(2);
    expect(
      JSON.stringify(repository.persistPlayerRefresh.mock.calls),
    ).not.toContain("TRANSIENT-PUUID");
  });

  it("selects the official Data Dragon version matching each normalized patch", async () => {
    const { process, repository } = setup();
    await process({
      platform: "EUW1",
      gameName: "Fixture Player",
      tagLine: "EUW",
      matchCount: 2,
      dataDragonVersions: ["16.10.1", "16.9.1"],
    });
    expect(repository.persistRankedMatch).toHaveBeenCalledWith(
      expect.objectContaining({ dataDragonVersion: "16.9.1" }),
    );
  });

  it("checks suppression before raw capture or downstream requests", async () => {
    const { process, source, raw, repository } = setup({ suppressed: true });
    await expect(
      process({
        platform: "EUW1",
        gameName: "Fixture Player",
        tagLine: "EUW",
      }),
    ).rejects.toThrow(/suppressed/);
    expect(source.request).toHaveBeenCalledTimes(1);
    expect(raw.capture).not.toHaveBeenCalled();
    expect(repository.persistPlayerRefresh).not.toHaveBeenCalled();
  });

  it("rejects unbounded match requests", async () => {
    const { process } = setup();
    await expect(
      process({
        platform: "EUW1",
        gameName: "Fixture Player",
        tagLine: "EUW",
        matchCount: 101,
      }),
    ).rejects.toThrow(/between 1 and 100/);
  });
});
