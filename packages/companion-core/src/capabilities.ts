import { COMPANION_POLICY_VERSION } from "./types";

export const COMPANION_CAPABILITY_VERSION = "companion-capability-v1.0.0";

export interface CompanionCapabilitySnapshot {
  version: typeof COMPANION_CAPABILITY_VERSION;
  policyVersion: typeof COMPANION_POLICY_VERSION;
  state: "disabled_pending_riot_review";
  reviewFixtureAvailable: true;
  localGameClientEnabled: false;
  relayEnabled: false;
  pairingEnabled: false;
  tauriDistributionEnabled: false;
  proposedLocalEndpoints: [
    "/liveclientdata/gamestats",
    "/liveclientdata/activeplayer",
  ];
  pollIntervalMs: 1000;
  transientRetentionSeconds: 600;
}

export function getCompanionCapability(): CompanionCapabilitySnapshot {
  return {
    version: COMPANION_CAPABILITY_VERSION,
    policyVersion: COMPANION_POLICY_VERSION,
    state: "disabled_pending_riot_review",
    reviewFixtureAvailable: true,
    localGameClientEnabled: false,
    relayEnabled: false,
    pairingEnabled: false,
    tauriDistributionEnabled: false,
    proposedLocalEndpoints: [
      "/liveclientdata/gamestats",
      "/liveclientdata/activeplayer",
    ],
    pollIntervalMs: 1000,
    transientRetentionSeconds: 600,
  };
}
