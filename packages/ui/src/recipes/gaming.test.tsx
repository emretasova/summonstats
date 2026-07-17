import { describe, expect, it } from "vitest";

import {
  DataLabel,
  FreshnessIndicator,
  MatchRowRecipe,
  RoleIndicator,
} from "./gaming";

describe("gaming presentation recipes", () => {
  it("preserves explicit source and freshness semantics", () => {
    expect(DataLabel({ label: "Riot fact" }).props.className).toContain("fact");
    expect(
      FreshnessIndicator({ freshness: "stale", label: "Stale" }).props[
        "data-freshness"
      ],
    ).toBe("stale");
  });

  it("accepts presentation-ready slots without calculating gameplay facts", () => {
    const row = MatchRowRecipe({
      result: "Win",
      identity: "Ahri",
      statistics: "4 / 2 / 8",
    });
    expect(row.props.children).toHaveLength(5);
    expect(RoleIndicator({ label: "Middle" }).props.children).toBe("Middle");
  });
});
