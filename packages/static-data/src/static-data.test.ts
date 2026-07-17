import { describe, expect, it } from "vitest";

import {
  assertManifestAllowed,
  championIconDescriptor,
  dataDragonCatalogUrl,
  dataDragonVersionsUrl,
  dataDragonSharedImageUrl,
  frontendReviewAssets,
  isOfficialDataDragonUrl,
  itemIconDescriptor,
  resolveDataDragonVersion,
} from "./index";

describe("Data Dragon boundary", () => {
  it("resolves a match only against supplied pinned official versions", () => {
    expect(
      resolveDataDragonVersion("15.14.123.456", ["15.15.1", "15.14.1"]),
    ).toBe("15.14.1");
    expect(resolveDataDragonVersion("15.14.1", ["latest"])).toBeNull();
  });

  it("builds allowlisted versioned descriptors", () => {
    const champion = championIconDescriptor({
      championKey: "Ahri",
      championName: "Ahri",
      version: "15.14.1",
      locale: "tr_TR",
    });
    const item = itemIconDescriptor({
      itemId: 3089,
      itemName: "Rabadon's Deathcap",
      version: "15.14.1",
      locale: "en_US",
    });
    expect(isOfficialDataDragonUrl(champion.url)).toBe(true);
    expect(isOfficialDataDragonUrl(item.url)).toBe(true);
    expect(champion.version).toBe("15.14.1");
    expect(dataDragonCatalogUrl("15.14.1", "tr_TR", "champion")).toBe(
      "https://ddragon.leagueoflegends.com/cdn/15.14.1/data/tr_TR/champion.json",
    );
    expect(dataDragonVersionsUrl()).toBe(
      "https://ddragon.leagueoflegends.com/api/versions.json",
    );
  });

  it("rejects user-controlled traversal and unpinned versions", () => {
    expect(() => dataDragonSharedImageUrl("../secret.png")).toThrow();
    expect(() =>
      championIconDescriptor({
        championKey: "Ahri",
        championName: "Ahri",
        version: "latest",
        locale: "en_US",
      }),
    ).toThrow();
  });
});

describe("asset rights policy", () => {
  it("allows review-only sources in local review", () => {
    expect(() =>
      assertManifestAllowed(frontendReviewAssets, "local_development", true),
    ).not.toThrow();
  });

  it("fails closed for review-only sources in public production", () => {
    expect(() =>
      assertManifestAllowed(frontendReviewAssets, "public", true),
    ).toThrow(/not approved for public production/u);
  });
});
