import type {
  CanonicalExplanationRequest,
  ProviderExplanationResponse,
} from "./types";

const categoryCopy: Record<"en" | "tr", Record<string, string>> = {
  en: {
    lane_execution: "Lane execution",
    resource_efficiency: "Resource efficiency",
    combat_impact: "Combat impact",
    map_objective_impact: "Map and objective impact",
    vision_information: "Vision and information",
    decision_consistency: "Decision consistency",
  },
  tr: {
    lane_execution: "Koridor uygulaması",
    resource_efficiency: "Kaynak verimliliği",
    combat_impact: "Çatışma etkisi",
    map_objective_impact: "Harita ve hedef etkisi",
    vision_information: "Görüş ve bilgi",
    decision_consistency: "Karar tutarlılığı",
  },
};

const copy = {
  en: {
    summary:
      "These notes restate the available evidence without adding new claims.",
    positive: "The recorded evidence marks this as a current strength.",
    neutral: "The recorded evidence does not support a strong direction yet.",
    attention: "The recorded evidence marks this as a useful focus area.",
    uncertainty: "Treat this as descriptive evidence, not a causal conclusion.",
    limitations: "Only validated findings supplied with this report were used.",
  },
  tr: {
    summary: "Bu notlar yeni iddia eklemeden mevcut kanıtı yeniden ifade eder.",
    positive: "Kaydedilen kanıt bunu mevcut bir güçlü yön olarak işaretliyor.",
    neutral: "Kaydedilen kanıt henüz güçlü bir yön göstermiyor.",
    attention:
      "Kaydedilen kanıt bunu yararlı bir odak alanı olarak işaretliyor.",
    uncertainty:
      "Bunu nedensel sonuç değil, betimleyici kanıt olarak değerlendirin.",
    limitations:
      "Yalnızca bu raporla sağlanan doğrulanmış bulgular kullanıldı.",
  },
} as const;

export function buildDeterministicExplanation(
  request: CanonicalExplanationRequest,
): ProviderExplanationResponse {
  const localeCopy = copy[request.locale];
  return {
    locale: request.locale,
    summary: localeCopy.summary,
    blocks: request.findings.map((finding) => ({
      findingId: finding.findingId,
      title: categoryCopy[request.locale][finding.category] ?? finding.category,
      explanation: localeCopy[finding.severity],
      evidenceFactIds: finding.evidence.map((evidence) => evidence.factId),
      uncertainty: localeCopy.uncertainty,
      ...(finding.suggestedActionId
        ? { actionId: finding.suggestedActionId }
        : {}),
    })),
    limitations: [localeCopy.limitations],
  };
}
