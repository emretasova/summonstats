import {
  COMPANION_RECOMMENDATION_VERSION,
  type CompanionRecommendation,
  type CompanionSnapshot,
} from "./types";

const commonLimitations = [
  "self_state_only",
  "not_a_prediction",
  "player_decides",
];

function option(
  input: Omit<CompanionRecommendation, "ruleVersion" | "limitations">,
): CompanionRecommendation {
  return {
    ...input,
    limitations: commonLimitations,
    ruleVersion: COMPANION_RECOMMENDATION_VERSION,
  };
}

export function createCompanionOptions(
  snapshot: CompanionSnapshot,
): CompanionRecommendation[] {
  const healthRatio = snapshot.self.currentHealth / snapshot.self.maxHealth;
  const conditions = new Set(snapshot.manualConditions);

  if (healthRatio <= 0.35) {
    return [
      option({
        intent: "safe",
        titleKey: "companion.options.createSpace",
        reasonKey: "companion.reasons.lowOwnHealth",
        requiredConditions: ["own_health_at_or_below_35_percent"],
        risk: "low",
        confidence: 0.9,
      }),
      option({
        intent: "tempo",
        titleKey: "companion.options.shortSafeWindow",
        reasonKey: "companion.reasons.preserveOptionality",
        requiredConditions: ["own_health_at_or_below_35_percent"],
        risk: "medium",
        confidence: 0.72,
      }),
    ];
  }

  if (snapshot.self.currentGold >= 1200 && conditions.has("recall_window")) {
    return [
      option({
        intent: "safe",
        titleKey: "companion.options.takeRecallWindow",
        reasonKey: "companion.reasons.ownGoldAndManualWindow",
        requiredConditions: ["own_gold_at_least_1200", "recall_window"],
        risk: "low",
        confidence: 0.86,
      }),
      option({
        intent: "tempo",
        titleKey: "companion.options.finishShortCycle",
        reasonKey: "companion.reasons.keepWindowBounded",
        requiredConditions: ["own_gold_at_least_1200", "recall_window"],
        risk: "medium",
        confidence: 0.7,
      }),
    ];
  }

  if (conditions.has("ahead") && healthRatio >= 0.65) {
    return [
      option({
        intent: "safe",
        titleKey: "companion.options.protectLead",
        reasonKey: "companion.reasons.manualAheadHealthy",
        requiredConditions: ["ahead", "own_health_at_least_65_percent"],
        risk: "low",
        confidence: 0.74,
      }),
      option({
        intent: "tempo",
        titleKey: "companion.options.buildTempo",
        reasonKey: "companion.reasons.manualAheadHealthy",
        requiredConditions: ["ahead", "own_health_at_least_65_percent"],
        risk: "medium",
        confidence: 0.7,
      }),
      option({
        intent: "aggressive",
        titleKey: "companion.options.acceptHigherRisk",
        reasonKey: "companion.reasons.manualAheadHealthy",
        requiredConditions: ["ahead", "own_health_at_least_65_percent"],
        risk: "high",
        confidence: 0.62,
      }),
    ];
  }

  return [];
}
