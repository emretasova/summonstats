import { platforms } from "@summonstats/contracts";
import { describe, expect, it } from "vitest";

import {
  getPlatformBaseUrl,
  getRegionalBaseUrl,
  getRegionalCluster,
  getServiceBaseUrl,
  platformToRegionalCluster,
  regionalClusters,
  waveOnePlatforms,
} from "./routing.js";

describe("Riot routing matrix", () => {
  it("maps every supported platform exactly once", () => {
    expect(Object.keys(platformToRegionalCluster).sort()).toEqual(
      [...platforms].sort(),
    );
    expect(platforms.map(getRegionalCluster)).toHaveLength(16);
  });

  it("maps platform membership to the four official regional clusters", () => {
    expect(getRegionalCluster("BR1")).toBe("AMERICAS");
    expect(getRegionalCluster("EUW1")).toBe("EUROPE");
    expect(getRegionalCluster("KR")).toBe("ASIA");
    expect(getRegionalCluster("OC1")).toBe("SEA");
    expect(regionalClusters).toEqual(["AMERICAS", "ASIA", "EUROPE", "SEA"]);
  });

  it("keeps Wave 1 explicit", () => {
    expect(waveOnePlatforms).toEqual(["EUW1", "KR", "TR1", "NA1"]);
  });

  it("constructs only official Riot host shapes", () => {
    expect(getPlatformBaseUrl("TR1")).toBe("https://tr1.api.riotgames.com");
    expect(getRegionalBaseUrl("EUROPE")).toBe(
      "https://europe.api.riotgames.com",
    );
    expect(getServiceBaseUrl("summoner-v4", "EUW1")).toBe(
      "https://euw1.api.riotgames.com",
    );
    expect(getServiceBaseUrl("match-v5", "EUW1")).toBe(
      "https://europe.api.riotgames.com",
    );
  });
});
