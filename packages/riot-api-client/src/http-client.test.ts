import { describe, expect, it, vi } from "vitest";

import { createRiotHttpClient } from "./http-client.js";

const budget = () => ({
  acquire: vi.fn(() => Promise.resolve()),
  pause: vi.fn(() => Promise.resolve()),
});

describe("Riot HTTP client", () => {
  it("uses the server header, follows no redirects, and returns JSON", async () => {
    const gate = budget();
    const transport = vi.fn(
      async (_url: URL | RequestInfo, init?: RequestInit) => {
        expect(new Headers(init?.headers).get("X-Riot-Token")).toBe(
          "server-secret",
        );
        expect(init?.redirect).toBe("error");
        return new Response('{"puuid":"restricted"}', {
          headers: { "content-type": "application/json" },
        });
      },
    );
    const client = createRiotHttpClient({
      apiKey: "server-secret",
      budget: gate,
      fetch: transport,
    });
    await expect(
      client.request({
        endpoint: "accountByRiotId",
        platform: "EUW1",
        path: { gameName: "Example", tagLine: "EUW" },
      }),
    ).resolves.toEqual({ puuid: "restricted" });
    expect(gate.acquire).toHaveBeenCalledWith({
      route: "europe",
      method: "accountByRiotId",
    });
  });

  it("pauses the distributed budget on a typed 429 without exposing the key", async () => {
    const gate = budget();
    const client = createRiotHttpClient({
      apiKey: "must-never-leak",
      budget: gate,
      fetch: async () =>
        new Response('{"status":"limited"}', {
          status: 429,
          headers: {
            "content-type": "application/json",
            "Retry-After": "7",
            "X-Rate-Limit-Type": "method",
          },
        }),
    });
    const request = client.request({
      endpoint: "matchById",
      platform: "KR",
      path: { matchId: "KR_1" },
    });
    await expect(request).rejects.toMatchObject({
      name: "RiotHttpError",
      status: 429,
      failure: { rateLimitType: "method", retryAfterSeconds: 7 },
    });
    await expect(
      request.catch((error: unknown) => String(error)),
    ).resolves.not.toContain("must-never-leak");
    expect(gate.pause).toHaveBeenCalledWith({
      route: "asia",
      method: "matchById",
      retryAfterSeconds: 7,
    });
  });

  it("rejects non-JSON and oversized payloads", async () => {
    const nonJson = createRiotHttpClient({
      apiKey: "key",
      budget: budget(),
      fetch: async () => new Response("html"),
    });
    await expect(
      nonJson.request({
        endpoint: "matchById",
        platform: "NA1",
        path: { matchId: "NA1_1" },
      }),
    ).rejects.toThrow(/non-JSON/);

    const oversized = createRiotHttpClient({
      apiKey: "key",
      budget: budget(),
      maxResponseBytes: 1024,
      fetch: async () =>
        new Response(JSON.stringify({ value: "x".repeat(1500) }), {
          headers: { "content-type": "application/json" },
        }),
    });
    await expect(
      oversized.request({
        endpoint: "matchById",
        platform: "NA1",
        path: { matchId: "NA1_1" },
      }),
    ).rejects.toThrow(/exceeded/);
  });
});
