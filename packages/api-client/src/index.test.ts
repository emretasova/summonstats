import { describe, expect, it, vi } from "vitest";

import {
  createAccountPrivacyRequest,
  createClient,
  getPlayer,
} from "./index.js";

describe("generated SummonStats API client", () => {
  it("calls the opaque player route with typed response data", async () => {
    let requestedUrl = "";
    const fetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        requestedUrl =
          input instanceof Request ? input.url : new Request(input, init).url;
        return new Response(
          JSON.stringify({
            playerId: "ply_01JZ8WQ4H8N5V2K3",
            platform: "EUW1",
            currentRiotId: { gameName: "Example Player", tagLine: "EUW" },
            summonerLevel: 321,
            responseState: "fresh",
            freshness: {
              identity: { state: "fresh" },
              rank: { state: "fresh" },
              mastery: { state: "pending" },
              matches: { state: "pending" },
              aggregates: { state: "unavailable" },
            },
            generatedAt: "2026-07-15T00:00:00.000Z",
            limitations: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    );
    const client = createClient({
      baseUrl: "https://api.summonstats.test",
      fetch,
    });

    const result = await getPlayer({
      client,
      path: { playerId: "ply_01JZ8WQ4H8N5V2K3" },
    });

    expect(result.data?.playerId).toBe("ply_01JZ8WQ4H8N5V2K3");
    expect(fetch).toHaveBeenCalledOnce();
    expect(requestedUrl).toBe(
      "https://api.summonstats.test/v1/players/ply_01JZ8WQ4H8N5V2K3",
    );
    expect(JSON.stringify(result.data).toLowerCase()).not.toContain("puuid");
  });

  it("sends the generated privacy idempotency header", async () => {
    let request: Request | undefined;
    const client = createClient({
      baseUrl: "https://api.summonstats.test",
      fetch: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        request = input instanceof Request ? input : new Request(input, init);
        return new Response(
          JSON.stringify({
            requestId: "prq_01JZ8WQ4H8N5V2K3",
            requestType: "export",
            state: "requested",
            requestedAt: "2026-07-15T00:00:00.000Z",
          }),
          { status: 202, headers: { "Content-Type": "application/json" } },
        );
      }),
    });

    const result = await createAccountPrivacyRequest({
      client,
      body: { requestType: "export" },
      headers: { "idempotency-key": "browser-generated-key" },
    });

    expect(result.data?.requestId).toBe("prq_01JZ8WQ4H8N5V2K3");
    expect(request?.headers.get("idempotency-key")).toBe(
      "browser-generated-key",
    );
    expect(request?.url).toBe(
      "https://api.summonstats.test/v1/account/privacy-requests",
    );
  });
});
