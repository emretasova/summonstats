export const performanceCategories = [
  "lane_execution",
  "resource_efficiency",
  "combat_impact",
  "map_objective_impact",
  "vision_information",
  "decision_consistency",
] as const;

export type PerformanceCategory = (typeof performanceCategories)[number];
export type MetricDirection = "higher_is_better" | "lower_is_better";

export interface MetricDefinition {
  category: PerformanceCategory;
  direction: MetricDirection;
}

export const performanceMetricDefinitions = {
  cs_delta_10: {
    category: "lane_execution",
    direction: "higher_is_better",
  },
  gold_delta_10: {
    category: "lane_execution",
    direction: "higher_is_better",
  },
  xp_delta_10: {
    category: "lane_execution",
    direction: "higher_is_better",
  },
  cs_per_minute: {
    category: "resource_efficiency",
    direction: "higher_is_better",
  },
  gold_per_minute: {
    category: "resource_efficiency",
    direction: "higher_is_better",
  },
  damage_per_gold: {
    category: "resource_efficiency",
    direction: "higher_is_better",
  },
  kill_participation: {
    category: "combat_impact",
    direction: "higher_is_better",
  },
  damage_share: {
    category: "combat_impact",
    direction: "higher_is_better",
  },
  death_share: {
    category: "combat_impact",
    direction: "lower_is_better",
  },
  objective_participation: {
    category: "map_objective_impact",
    direction: "higher_is_better",
  },
  turret_participation: {
    category: "map_objective_impact",
    direction: "higher_is_better",
  },
  pre_objective_death_rate: {
    category: "map_objective_impact",
    direction: "lower_is_better",
  },
  vision_score_per_minute: {
    category: "vision_information",
    direction: "higher_is_better",
  },
  wards_placed_per_minute: {
    category: "vision_information",
    direction: "higher_is_better",
  },
  wards_cleared_per_minute: {
    category: "vision_information",
    direction: "higher_is_better",
  },
  low_value_death_rate: {
    category: "decision_consistency",
    direction: "lower_is_better",
  },
  economy_variance: {
    category: "decision_consistency",
    direction: "lower_is_better",
  },
  build_timing_percentile: {
    category: "decision_consistency",
    direction: "higher_is_better",
  },
} as const satisfies Record<string, MetricDefinition>;

export type PerformanceMetricKey = keyof typeof performanceMetricDefinitions;

export function getMetricDefinition(
  metricKey: PerformanceMetricKey,
): MetricDefinition {
  return performanceMetricDefinitions[metricKey];
}
