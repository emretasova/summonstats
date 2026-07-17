import { describe, expect, it } from "vitest";

import { buildReviewFixture } from "./review-fixture";
import { resolveCompanionReviewMode } from "./runtime";

describe("companion review runtime", () => {
  it("is fixture-only and exposes no local or relay capability", () => {
    expect(resolveCompanionReviewMode(undefined)).toEqual({
      mode: "review_fixture",
      localGameClientEnabled: false,
      relayEnabled: false,
      pairingEnabled: false,
      tauriEnabled: false,
    });
  });

  it("rejects every attempted live mode", () => {
    for (const mode of ["live", "tauri", "local_client", "relay"] as const) {
      expect(() => resolveCompanionReviewMode(mode)).toThrow(
        "companion_live_mode_requires_riot_review",
      );
    }
  });

  it("renders only policy-safe fixture alternatives", () => {
    const value = buildReviewFixture(["ahead"]);
    expect(value.options).toHaveLength(3);
    expect(JSON.stringify(value)).not.toMatch(
      /riotId|summoner|enemy|opponent|cooldown|unseen|location/i,
    );
  });
});
