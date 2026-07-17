export const COMMERCIAL_POLICY_VERSION = "commercial-gate-v1.0.0";

export const commercialTierCatalog = [
  {
    tier: "free",
    availability: "planned_free" as const,
    features: [
      "regional_player_search",
      "public_match_history",
      "champion_role_aggregates",
      "specialist_methodology",
      "legal_privacy_deletion",
    ],
  },
  {
    tier: "plus",
    availability: "disabled_pending_approval" as const,
    features: [
      "saved_private_reports",
      "expanded_private_progress",
      "reviewed_grounded_explanations",
    ],
  },
] as const;

export interface CommercialActivationEvidence {
  riotProductStatus: "unregistered" | "pending" | "approved" | "acknowledged";
  featureAuditRecorded: boolean;
  meaningfulFreeTierReady: boolean;
  transformativeContentReviewPassed: boolean;
  billingSecurityReviewPassed: boolean;
  legalAndRefundTermsPublished: boolean;
}

export function evaluateCommercialActivation(
  evidence: CommercialActivationEvidence,
) {
  const blockers: string[] = [];
  if (
    evidence.riotProductStatus !== "approved" &&
    evidence.riotProductStatus !== "acknowledged"
  ) {
    blockers.push("riot_approved_or_acknowledged_required");
  }
  if (!evidence.featureAuditRecorded) blockers.push("feature_audit_required");
  if (!evidence.meaningfulFreeTierReady) blockers.push("free_tier_required");
  if (!evidence.transformativeContentReviewPassed) {
    blockers.push("transformative_content_review_required");
  }
  if (!evidence.billingSecurityReviewPassed) {
    blockers.push("billing_security_review_required");
  }
  if (!evidence.legalAndRefundTermsPublished) {
    blockers.push("legal_refund_terms_required");
  }
  return {
    version: COMMERCIAL_POLICY_VERSION,
    state:
      blockers.length === 0
        ? ("eligible_for_owner_activation" as const)
        : ("disabled" as const),
    freeTierRequired: true as const,
    blockers,
  };
}
