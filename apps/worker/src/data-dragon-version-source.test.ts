import { describe, expect, it, vi } from "vitest";

import { fetchOfficialDataDragonVersions } from "./data-dragon-version-source.js";

describe("official Data Dragon version source", () => {
  it("accepts a bounded pinned version list", async () => {
    const transport = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify(["16.14.1", "16.13.1"]), {
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    await expect(fetchOfficialDataDragonVersions(transport)).resolves.toEqual([
      "16.14.1",
      "16.13.1",
    ]);
    expect(transport).toHaveBeenCalledWith(
      "https://ddragon.leagueoflegends.com/api/versions.json",
      expect.objectContaining({ redirect: "error" }),
    );
  });

  it("rejects latest and malformed values", async () => {
    const transport = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify(["latest"]))),
    );
    await expect(fetchOfficialDataDragonVersions(transport)).rejects.toThrow(
      /pinned/u,
    );
  });
});
