import { buildCanonicalExplanationRequest } from "./request-policy";
import type { ExplanationRequestInput } from "./types";

export function explanationInput(
  overrides: Partial<ExplanationRequestInput> = {},
): ExplanationRequestInput {
  return {
    reportId: "rpt_aiexplanation01",
    locale: "en",
    detail: "standard",
    tone: "supportive",
    findings: [
      {
        findingId: "fnd_aifinding0001",
        category: "vision_information",
        severity: "attention",
        confidence: 0.84,
        evidence: [
          {
            factId: "vision-rate",
            labelKey: "analysis.metric.vision_rate",
            value: 75,
            unit: "percent",
            reliability: "reliable",
          },
        ],
        limitations: ["This observation is descriptive, not causal."],
        suggestedActionId: "analysis.action.review_vision",
      },
    ],
    actions: [
      {
        actionId: "analysis.action.review_vision",
        label: "Review the supplied vision evidence",
        findingIds: ["fnd_aifinding0001"],
      },
    ],
    glossary: [
      {
        term: "vision",
        explanation: "Information created by visible map coverage",
      },
    ],
    ...overrides,
  };
}

export function canonicalExplanationRequest(
  overrides: Partial<ExplanationRequestInput> = {},
) {
  return buildCanonicalExplanationRequest(explanationInput(overrides));
}

export function validProviderOutput(locale: "en" | "tr" = "en") {
  return locale === "tr"
    ? {
        locale,
        summary: "Kanıt, incelenebilecek tutarlı bir odak alanı gösteriyor.",
        blocks: [
          {
            findingId: "fnd_aifinding0001",
            title: "Görüş ve bilgi",
            explanation: "Kaydedilen oran yüzde 75 olarak görünüyor.",
            evidenceFactIds: ["vision-rate"],
            uncertainty: "Bu ilişki tek başına neden göstermez.",
            actionId: "analysis.action.review_vision",
          },
        ],
        limitations: ["Yalnızca sağlanan doğrulanmış kanıt kullanıldı."],
      }
    : {
        locale,
        summary: "The evidence shows a consistent focus area worth reviewing.",
        blocks: [
          {
            findingId: "fnd_aifinding0001",
            title: "Vision and information",
            explanation: "The recorded rate is 75 percent.",
            evidenceFactIds: ["vision-rate"],
            uncertainty: "This relationship alone does not establish cause.",
            actionId: "analysis.action.review_vision",
          },
        ],
        limitations: ["Only the supplied validated evidence was used."],
      };
}
