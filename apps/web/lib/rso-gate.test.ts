import { describe, expect, it } from "vitest";

import {
  assertRsoOwnershipUnavailable,
  riotOwnershipCapability,
} from "./rso-gate";

describe("RSO approval gate", () => {
  it("cannot claim or configure ownership before approval", () => {
    expect(riotOwnershipCapability).toEqual({
      state: "disabled_pending_riot_approval",
      ownershipClaimsAllowed: false,
      providerConfigured: false,
    });
    expect(assertRsoOwnershipUnavailable).toThrow(/approval/i);
  });
});
