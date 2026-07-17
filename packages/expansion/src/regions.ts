import { platforms, type Platform } from "@summonstats/contracts/platform";

export const REGION_ROLLOUT_VERSION = "region-rollout-v1.0.0";

export type RolloutWave = "wave1" | "wave2" | "wave3";
export type RegionalCluster = "AMERICAS" | "EUROPE" | "ASIA" | "SEA";

export interface PlatformRolloutEntry {
  platform: Platform;
  cluster: RegionalCluster;
  wave: RolloutWave;
  state: "configured_disabled";
}

const clusterByPlatform: Record<Platform, RegionalCluster> = {
  BR1: "AMERICAS",
  EUN1: "EUROPE",
  EUW1: "EUROPE",
  JP1: "ASIA",
  KR: "ASIA",
  LA1: "AMERICAS",
  LA2: "AMERICAS",
  NA1: "AMERICAS",
  OC1: "SEA",
  TR1: "EUROPE",
  RU: "EUROPE",
  PH2: "SEA",
  SG2: "SEA",
  TH2: "SEA",
  TW2: "SEA",
  VN2: "SEA",
};

const waveByPlatform: Record<Platform, RolloutWave> = {
  EUW1: "wave1",
  KR: "wave1",
  TR1: "wave1",
  NA1: "wave1",
  EUN1: "wave2",
  BR1: "wave2",
  JP1: "wave2",
  OC1: "wave2",
  LA1: "wave2",
  LA2: "wave2",
  RU: "wave3",
  PH2: "wave3",
  SG2: "wave3",
  TH2: "wave3",
  TW2: "wave3",
  VN2: "wave3",
};

export const platformRolloutCatalog: readonly PlatformRolloutEntry[] =
  platforms.map((platform) => ({
    platform,
    cluster: clusterByPlatform[platform],
    wave: waveByPlatform[platform],
    state: "configured_disabled",
  }));

export interface PlatformActivationEvidence {
  productApproved: boolean;
  productionKeyAvailable: boolean;
  routeContractPassed: boolean;
  rateBudgetReady: boolean;
  deletionDrillPassed: boolean;
  monitoringReady: boolean;
  previousWaveOperationalReviewPassed: boolean;
  platformPolicyReviewVersion: string | null;
}

export function evaluatePlatformActivation(
  platform: Platform,
  evidence: PlatformActivationEvidence,
) {
  const entry = platformRolloutCatalog.find(
    (item) => item.platform === platform,
  );
  if (!entry) throw new Error("unknown_platform");
  const blockers: string[] = [];
  if (!evidence.productApproved)
    blockers.push("riot_product_approval_required");
  if (!evidence.productionKeyAvailable)
    blockers.push("production_key_required");
  if (!evidence.routeContractPassed) blockers.push("route_contract_required");
  if (!evidence.rateBudgetReady) blockers.push("rate_budget_required");
  if (!evidence.deletionDrillPassed) blockers.push("deletion_drill_required");
  if (!evidence.monitoringReady) blockers.push("monitoring_required");
  if (!evidence.platformPolicyReviewVersion)
    blockers.push("policy_review_required");
  if (entry.wave !== "wave1" && !evidence.previousWaveOperationalReviewPassed) {
    blockers.push("previous_wave_review_required");
  }
  return {
    version: REGION_ROLLOUT_VERSION,
    platform,
    cluster: entry.cluster,
    wave: entry.wave,
    state:
      blockers.length === 0
        ? ("eligible_for_owner_activation" as const)
        : ("blocked" as const),
    blockers,
  };
}
