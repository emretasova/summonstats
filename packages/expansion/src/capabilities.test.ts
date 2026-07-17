import { describe, expect, it } from "vitest";

import { getExpansionCapabilities } from "./capabilities";

describe("expansion capability summary", () => {
  it("publishes only fail-closed preparation states", () => {
    const value = getExpansionCapabilities();
    expect(value.regionExpansion.state).toBe("configured_disabled");
    expect(value.verifiedProfiles.state).toBe("disabled_pending_riot_review");
    expect(value.monetization.state).toBe("disabled_pending_approval");
    expect(value.analyticsStore.state).toBe("deferred_pending_measurements");
    expect(JSON.stringify(value)).not.toMatch(
      /price|checkout|payment|entitlement|identityEvidence/i,
    );
  });
});
