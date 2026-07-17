import { platforms } from "@summonstats/contracts/platform";
import { describe, expect, it } from "vitest";

import { evaluatePlatformActivation, platformRolloutCatalog } from "./regions";

const completeEvidence = {
  productApproved: true,
  productionKeyAvailable: true,
  routeContractPassed: true,
  rateBudgetReady: true,
  deletionDrillPassed: true,
  monitoringReady: true,
  previousWaveOperationalReviewPassed: true,
  platformPolicyReviewVersion: "riot-policy-2026-07-16",
};

describe("regional expansion", () => {
  it("models every official platform exactly once and keeps all disabled", () => {
    expect(platformRolloutCatalog.map((item) => item.platform).sort()).toEqual(
      [...platforms].sort(),
    );
    expect(
      new Set(platformRolloutCatalog.map((item) => item.platform)).size,
    ).toBe(platforms.length);
    expect(new Set(platformRolloutCatalog.map((item) => item.state))).toEqual(
      new Set(["configured_disabled"]),
    );
  });

  it("assigns Wave 1, Wave 2, and SEA/remaining waves explicitly", () => {
    expect(
      platformRolloutCatalog.filter((item) => item.wave === "wave1"),
    ).toHaveLength(4);
    expect(
      platformRolloutCatalog.find((item) => item.platform === "EUN1")?.wave,
    ).toBe("wave2");
    expect(
      platformRolloutCatalog.find((item) => item.platform === "PH2")?.wave,
    ).toBe("wave3");
    expect(
      platformRolloutCatalog.find((item) => item.platform === "OC1")?.cluster,
    ).toBe("SEA");
  });

  it("fails closed with explicit operational and approval blockers", () => {
    const result = evaluatePlatformActivation("BR1", {
      ...completeEvidence,
      productApproved: false,
      routeContractPassed: false,
      previousWaveOperationalReviewPassed: false,
    });
    expect(result.state).toBe("blocked");
    expect(result.blockers).toEqual([
      "riot_product_approval_required",
      "route_contract_required",
      "previous_wave_review_required",
    ]);
  });

  it("only reports eligibility and never activates a platform", () => {
    expect(evaluatePlatformActivation("EUN1", completeEvidence)).toMatchObject({
      state: "eligible_for_owner_activation",
      platform: "EUN1",
      wave: "wave2",
      blockers: [],
    });
    expect(
      platformRolloutCatalog.find((item) => item.platform === "EUN1")?.state,
    ).toBe("configured_disabled");
  });
});
