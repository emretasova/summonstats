import { describe, expect, it } from "vitest";

import {
  createDesignRegistry,
  getActiveDesignProfile,
  getProductionDesignProfile,
  immersiveEsportsProfile,
} from "./registry";
import type { DesignProfile } from "./types";

const previewProfile: DesignProfile = {
  ...immersiveEsportsProfile,
  id: "minimal-analytics-v1",
  status: "preview",
  themeId: "minimal-analytics-v1",
};

describe("design registry", () => {
  it("keeps exactly one active profile while preview profiles are replaceable", () => {
    const registry = createDesignRegistry([
      immersiveEsportsProfile,
      previewProfile,
    ]);
    expect(getActiveDesignProfile(registry).id).toBe("immersive-esports-v1");
    expect(() =>
      getProductionDesignProfile("minimal-analytics-v1", registry),
    ).toThrow(/Preview design profile/u);
  });

  it("rejects duplicate or ambiguous active profiles", () => {
    expect(() =>
      createDesignRegistry([immersiveEsportsProfile, immersiveEsportsProfile]),
    ).toThrow(/Duplicate/u);
    expect(() => createDesignRegistry([previewProfile])).toThrow(
      /exactly one/u,
    );
  });
});
