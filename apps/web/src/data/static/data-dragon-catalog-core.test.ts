import { describe, expect, it } from "vitest";

import {
  findDataDragonChampionBySlug,
  parseDataDragonCatalog,
} from "./data-dragon-catalog-core";

describe("Data Dragon catalog parsing", () => {
  it("normalizes champion, item and rune records without HTML fields", () => {
    const catalog = parseDataDragonCatalog({
      version: "16.14.1",
      locale: "tr_TR",
      champions: {
        data: { LeeSin: { id: "LeeSin", key: "64", name: "Lee Sin" } },
      },
      items: { data: { "3078": { name: "Üçlü Kuvvet" } } },
      runes: [
        {
          slots: [
            {
              runes: [
                {
                  id: 8112,
                  name: "Elektrik Ver",
                  icon: "perk-images/Styles/Domination/Electrocute/Electrocute.png",
                },
              ],
            },
          ],
        },
      ],
    });

    expect(catalog.champions.get(64)).toMatchObject({
      key: "LeeSin",
      slug: "lee-sin",
      name: "Lee Sin",
    });
    expect(catalog.items.get(3078)?.name).toBe("Üçlü Kuvvet");
    expect(catalog.runes.get(8112)?.imagePath).toContain("Electrocute.png");
    expect(catalog.runes.get(5008)?.imagePath).toBe(
      "perk-images/StatMods/StatModsAdaptiveForceIcon.png",
    );
    expect(findDataDragonChampionBySlug(catalog, "LEE-SIN")?.id).toBe(64);
    expect(findDataDragonChampionBySlug(catalog, "../../remote")).toBeNull();
  });

  it("fails closed for an empty or malformed catalog", () => {
    expect(() =>
      parseDataDragonCatalog({
        version: "16.14.1",
        locale: "en_US",
        champions: { data: {} },
        items: { data: {} },
        runes: [],
      }),
    ).toThrow(/empty/u);
  });
});
