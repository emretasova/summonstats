import { describe, expect, it } from "vitest";

import { demoPlayer, specialists } from "./demo-data";

describe("isolated demo fixtures", () => {
  it("uses fictional fixtures and all Wave 1 platforms", () => {
    expect(demoPlayer.riotId).toContain("#");
    expect(
      new Set(specialists.map((specialist) => specialist.platform)),
    ).toEqual(new Set(["EUW1", "KR", "TR1", "NA1"]));
  });

  it("never labels Specialist Score as rank or MMR", () => {
    expect(Object.keys(demoPlayer)).not.toContain("mmr");
  });
});
