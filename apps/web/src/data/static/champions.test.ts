import { describe, expect, it } from "vitest";

import {
  championDirectory,
  championIcon,
  DEMO_DATA_DRAGON_VERSION,
  resolveChampion,
} from "./champions";

describe("pinned champion directory", () => {
  it("resolves only allowlisted slugs and a pinned Data Dragon version", () => {
    const ahri = resolveChampion("AHRI");
    expect(ahri?.id).toBe(103);
    expect(resolveChampion("../../remote")).toBeNull();
    expect(DEMO_DATA_DRAGON_VERSION).not.toBe("latest");
    expect(championIcon(ahri!, "tr").url).toContain("/16.14.1/");
  });

  it("keeps every route slug unique", () => {
    const slugs = championDirectory.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
