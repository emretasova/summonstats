export const VERIFIED_PROFILE_POLICY_VERSION = "verified-profile-gate-v1.0.0";

export interface VerifiedProfileActivationEvidence {
  riotFeatureAuditRecorded: boolean;
  manualReviewerRbacReady: boolean;
  evidenceRetentionPolicyReady: boolean;
  appealAndRevocationWorkflowReady: boolean;
  consentAndPublicDisplayCopyReady: boolean;
  automatedIdentityMatchingDisabled: boolean;
}

export function evaluateVerifiedProfileActivation(
  evidence: VerifiedProfileActivationEvidence,
) {
  const blockers: string[] = [];
  if (!evidence.riotFeatureAuditRecorded)
    blockers.push("riot_feature_audit_required");
  if (!evidence.manualReviewerRbacReady)
    blockers.push("reviewer_rbac_required");
  if (!evidence.evidenceRetentionPolicyReady) {
    blockers.push("evidence_retention_policy_required");
  }
  if (!evidence.appealAndRevocationWorkflowReady) {
    blockers.push("appeal_revocation_required");
  }
  if (!evidence.consentAndPublicDisplayCopyReady) {
    blockers.push("consent_display_copy_required");
  }
  if (!evidence.automatedIdentityMatchingDisabled) {
    blockers.push("automated_identity_matching_must_be_disabled");
  }
  return {
    version: VERIFIED_PROFILE_POLICY_VERSION,
    state:
      blockers.length === 0
        ? ("eligible_for_manual_workflow_implementation" as const)
        : ("disabled" as const),
    manualOnly: true as const,
    blockers,
  };
}
