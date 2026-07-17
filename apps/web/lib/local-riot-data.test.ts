import { describe, expect, it } from "vitest";

import {
  isLocalRiotWebConfigured,
  readLocalRiotWebConfig,
} from "./local-riot-config";

describe("local Riot web configuration", () => {
  it("selects local navigation only for a valid non-production loopback configuration", () => {
    expect(
      isLocalRiotWebConfigured({
        LOCAL_RIOT_WEB_MODE: "enabled",
        SUMMONSTATS_API_BASE_URL: "http://127.0.0.1:3001",
        NODE_ENV: "development",
      }),
    ).toBe(true);
    expect(
      isLocalRiotWebConfigured({
        LOCAL_RIOT_WEB_MODE: "enabled",
        SUMMONSTATS_API_BASE_URL: "https://api.example.com",
        NODE_ENV: "development",
      }),
    ).toBe(false);
    expect(
      isLocalRiotWebConfigured({
        LOCAL_RIOT_WEB_MODE: "enabled",
        SUMMONSTATS_API_BASE_URL: "http://127.0.0.1:3001",
        NODE_ENV: "production",
      }),
    ).toBe(false);
  });

  it("requires an explicit non-production loopback API", () => {
    expect(() => readLocalRiotWebConfig({})).toThrow(/disabled/);
    expect(
      readLocalRiotWebConfig({
        LOCAL_RIOT_WEB_MODE: "enabled",
        NODE_ENV: "development",
        SUMMONSTATS_API_BASE_URL: "http://127.0.0.1:3001",
      }),
    ).toEqual({ apiBaseUrl: "http://127.0.0.1:3001" });
    expect(() =>
      readLocalRiotWebConfig({
        LOCAL_RIOT_WEB_MODE: "enabled",
        NODE_ENV: "production",
        SUMMONSTATS_API_BASE_URL: "https://api.example.com",
      }),
    ).toThrow(/forbidden/);
    expect(() =>
      readLocalRiotWebConfig({
        LOCAL_RIOT_WEB_MODE: "enabled",
        NODE_ENV: "development",
        SUMMONSTATS_API_BASE_URL: "https://api.example.com",
      }),
    ).toThrow(/loopback/);
  });
});
