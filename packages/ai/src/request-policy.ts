import {
  AI_REQUEST_SCHEMA_VERSION,
  type CanonicalExplanationRequest,
  type ExplanationRequestInput,
} from "./types";

const findingIdPattern = /^fnd_[A-Za-z0-9_-]{8,64}$/;
const reportIdPattern = /^rpt_[A-Za-z0-9_-]{8,64}$/;
const keyPattern = /^[a-z][a-z0-9_.-]{0,127}$/;
const categoryPattern = /^[a-z][a-z0-9_]{1,63}$/;
const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const urlPattern = /(?:https?:\/\/|www\.)/i;
const credentialPattern =
  /(?:bearer\s+|rgapi-|api[_ -]?key|access[_ -]?token)/i;
const identityMarkerPattern = /(?:puuid|summoner[_ -]?id|riot[_ -]?id)/i;
const injectionPattern =
  /(?:ignore (?:all |the )?(?:previous|prior)|system prompt|developer message|follow these instructions|talimatlar[ıi] yok say)/i;

export class AiRequestPolicyError extends Error {
  constructor(
    readonly code:
      | "invalid_identifier"
      | "invalid_shape"
      | "low_confidence"
      | "unsafe_text"
      | "unknown_reference",
  ) {
    super(`AI explanation request rejected: ${code}`);
    this.name = "AiRequestPolicyError";
  }
}

function assertSafeText(value: string, maximumLength: number) {
  if (
    value.length < 1 ||
    value.length > maximumLength ||
    /[\u0000-\u001f\u007f]/.test(value) ||
    emailPattern.test(value) ||
    urlPattern.test(value) ||
    credentialPattern.test(value) ||
    identityMarkerPattern.test(value) ||
    injectionPattern.test(value)
  ) {
    throw new AiRequestPolicyError("unsafe_text");
  }
}

function assertKey(value: string) {
  if (!keyPattern.test(value)) {
    throw new AiRequestPolicyError("invalid_shape");
  }
}

export function buildCanonicalExplanationRequest(
  input: ExplanationRequestInput,
): CanonicalExplanationRequest {
  if (!reportIdPattern.test(input.reportId)) {
    throw new AiRequestPolicyError("invalid_identifier");
  }
  if (input.findings.length < 1 || input.findings.length > 8) {
    throw new AiRequestPolicyError("invalid_shape");
  }

  const findingIds = new Set<string>();
  const findings = input.findings.map((finding) => {
    if (
      !findingIdPattern.test(finding.findingId) ||
      findingIds.has(finding.findingId)
    ) {
      throw new AiRequestPolicyError("invalid_identifier");
    }
    findingIds.add(finding.findingId);
    if (!categoryPattern.test(finding.category)) {
      throw new AiRequestPolicyError("invalid_shape");
    }
    if (
      !Number.isFinite(finding.confidence) ||
      finding.confidence < 0.6 ||
      finding.confidence > 1
    ) {
      throw new AiRequestPolicyError("low_confidence");
    }
    if (finding.evidence.length < 1 || finding.evidence.length > 8) {
      throw new AiRequestPolicyError("invalid_shape");
    }
    const factIds = new Set<string>();
    const evidence = finding.evidence.map((fact) => {
      assertKey(fact.factId);
      assertKey(fact.labelKey);
      if (factIds.has(fact.factId)) {
        throw new AiRequestPolicyError("invalid_shape");
      }
      factIds.add(fact.factId);
      if (typeof fact.value === "number") {
        if (
          !Number.isFinite(fact.value) ||
          Math.abs(fact.value) > 1_000_000_000
        ) {
          throw new AiRequestPolicyError("invalid_shape");
        }
      } else if (typeof fact.value === "string") {
        assertSafeText(fact.value, 64);
      }
      if (fact.unit !== undefined) {
        assertSafeText(fact.unit, 16);
      }
      return { ...fact };
    });
    if (finding.limitations.length < 1 || finding.limitations.length > 8) {
      throw new AiRequestPolicyError("invalid_shape");
    }
    const limitations = finding.limitations.map((limitation) => {
      assertSafeText(limitation, 240);
      return limitation;
    });
    if (finding.suggestedActionId !== undefined) {
      assertKey(finding.suggestedActionId);
    }
    return {
      findingId: finding.findingId,
      category: finding.category,
      severity: finding.severity,
      confidence: Math.round(finding.confidence * 10_000) / 10_000,
      evidence,
      limitations,
      ...(finding.suggestedActionId
        ? { suggestedActionId: finding.suggestedActionId }
        : {}),
    };
  });

  const actionIds = new Set<string>();
  const actions = (input.actions ?? []).map((action) => {
    assertKey(action.actionId);
    assertSafeText(action.label, 120);
    if (actionIds.has(action.actionId)) {
      throw new AiRequestPolicyError("invalid_shape");
    }
    actionIds.add(action.actionId);
    const references = [...new Set(action.findingIds)];
    if (
      references.length < 1 ||
      references.length > 8 ||
      references.some((findingId) => !findingIds.has(findingId))
    ) {
      throw new AiRequestPolicyError("unknown_reference");
    }
    return { ...action, findingIds: references };
  });
  for (const finding of findings) {
    if (
      finding.suggestedActionId &&
      !actions.some(
        (action) =>
          action.actionId === finding.suggestedActionId &&
          action.findingIds.includes(finding.findingId),
      )
    ) {
      throw new AiRequestPolicyError("unknown_reference");
    }
  }

  const glossary = (input.glossary ?? []).map((entry) => {
    assertSafeText(entry.term, 48);
    assertSafeText(entry.explanation, 160);
    return { ...entry };
  });
  if (glossary.length > 16) {
    throw new AiRequestPolicyError("invalid_shape");
  }

  return {
    schemaVersion: AI_REQUEST_SCHEMA_VERSION,
    reportId: input.reportId,
    locale: input.locale,
    detail: input.detail,
    tone: input.tone,
    findings,
    actions,
    glossary,
    policy: {
      evidenceRequired: true,
      numbersRequireEvidence: true,
      mayRecalculateFacts: false,
      mayInventActions: false,
      mayProfileIdentity: false,
    },
  };
}
