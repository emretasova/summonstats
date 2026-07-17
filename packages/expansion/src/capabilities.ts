import { commercialTierCatalog } from "./commercial";
import { platformRolloutCatalog, type PlatformRolloutEntry } from "./regions";

export const EXPANSION_CAPABILITY_VERSION = "expansion-capability-v1.0.0";

export interface ExpansionCapabilitySnapshot {
  version: typeof EXPANSION_CAPABILITY_VERSION;
  regionExpansion: {
    state: "configured_disabled";
    platforms: PlatformRolloutEntry[];
  };
  verifiedProfiles: {
    state: "disabled_pending_riot_review";
    manualOnly: true;
  };
  monetization: {
    state: "disabled_pending_approval";
    freeTierRequired: true;
    tiers: {
      tier: "free" | "plus";
      availability: "planned_free" | "disabled_pending_approval";
      features: string[];
    }[];
  };
  analyticsStore: {
    state: "deferred_pending_measurements";
    currentStore: "postgresql";
  };
}

export function getExpansionCapabilities(): ExpansionCapabilitySnapshot {
  return {
    version: EXPANSION_CAPABILITY_VERSION,
    regionExpansion: {
      state: "configured_disabled",
      platforms: platformRolloutCatalog.map((entry) => ({ ...entry })),
    },
    verifiedProfiles: {
      state: "disabled_pending_riot_review",
      manualOnly: true,
    },
    monetization: {
      state: "disabled_pending_approval",
      freeTierRequired: true,
      tiers: commercialTierCatalog.map((tier) => ({
        ...tier,
        features: [...tier.features],
      })),
    },
    analyticsStore: {
      state: "deferred_pending_measurements",
      currentStore: "postgresql",
    },
  };
}
