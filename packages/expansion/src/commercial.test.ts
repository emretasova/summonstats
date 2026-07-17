import { describe, expect, it } from "vitest";

import {
  commercialTierCatalog,
  evaluateCommercialActivation,
} from "./commercial";
import { evaluateVerifiedProfileActivation } from "./verification";

describe("commercial and verified-profile gates", () => {
  it("keeps a meaningful free catalog and paid access disabled", () => {
    expect(commercialTierCatalog[0]).toMatchObject({
      tier: "free",
      availability: "planned_free",
    });
    expect(commercialTierCatalog[0].features.length).toBeGreaterThanOrEqual(5);
    expect(commercialTierCatalog[1].availability).toBe(
      "disabled_pending_approval",
    );
  });

  it("requires approved or acknowledged Riot status and every launch control", () => {
    const blocked = evaluateCommercialActivation({
      riotProductStatus: "pending",
      featureAuditRecorded: false,
      meaningfulFreeTierReady: true,
      transformativeContentReviewPassed: false,
      billingSecurityReviewPassed: false,
      legalAndRefundTermsPublished: false,
    });
    expect(blocked.state).toBe("disabled");
    expect(blocked.blockers).toContain(
      "riot_approved_or_acknowledged_required",
    );
    expect(blocked.freeTierRequired).toBe(true);
  });

  it("reports commercial eligibility without prices, checkout, or entitlement", () => {
    expect(
      evaluateCommercialActivation({
        riotProductStatus: "approved",
        featureAuditRecorded: true,
        meaningfulFreeTierReady: true,
        transformativeContentReviewPassed: true,
        billingSecurityReviewPassed: true,
        legalAndRefundTermsPublished: true,
      }),
    ).toEqual({
      version: "commercial-gate-v1.0.0",
      state: "eligible_for_owner_activation",
      freeTierRequired: true,
      blockers: [],
    });
  });

  it("requires manual verification and rejects automated matching", () => {
    const result = evaluateVerifiedProfileActivation({
      riotFeatureAuditRecorded: true,
      manualReviewerRbacReady: true,
      evidenceRetentionPolicyReady: true,
      appealAndRevocationWorkflowReady: true,
      consentAndPublicDisplayCopyReady: true,
      automatedIdentityMatchingDisabled: false,
    });
    expect(result.state).toBe("disabled");
    expect(result.manualOnly).toBe(true);
    expect(result.blockers).toEqual([
      "automated_identity_matching_must_be_disabled",
    ]);
  });
});
