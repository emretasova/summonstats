import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  getLocalMatchup,
  getLocalSpecialists,
  LocalRiotApiError,
} from "./local-riot-data";

function enableLocalMode() {
  vi.stubEnv("LOCAL_RIOT_WEB_MODE", "enabled");
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("SUMMONSTATS_API_BASE_URL", "http://127.0.0.1:3001");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("local Riot analytics client", () => {
  it("sends allowlisted specialist filters and validates the response", async () => {
    enableLocalMode();
    const fetchMock = vi.fn(async () =>
      Response.json({
        items: [],
        generatedAt: "2026-07-16T09:00:00.000Z",
        limitations: ["No eligible local specialist projections yet."],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getLocalSpecialists({
        championId: 103,
        role: "MIDDLE",
        platform: "TR1",
        count: 20,
      }),
    ).resolves.toMatchObject({ items: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:3001/v1/specialists?championId=103&role=MIDDLE&platform=TR1&count=20",
      expect.objectContaining({ cache: "no-store", redirect: "error" }),
    );
  });

  it("uses the contracted matchup route and rejects invalid payloads", async () => {
    enableLocalMode();
    const fetchMock = vi.fn(async () => Response.json({ unexpected: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getLocalMatchup(103, "MIDDLE", 134)).rejects.toMatchObject({
      status: 502,
      safeCode: "local_api_contract_mismatch",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:3001/v1/matchups/103/MIDDLE/134",
      expect.any(Object),
    );
  });

  it("maps upstream failures to a safe local error", async () => {
    enableLocalMode();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ code: "rate_budget_exhausted" }, { status: 429 }),
      ),
    );

    const error = await getLocalSpecialists().catch(
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(LocalRiotApiError);
    expect(error).toMatchObject({
      status: 429,
      safeCode: "rate_budget_exhausted",
    });
  });
});
