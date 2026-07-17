import type { BenchmarkMetricResult } from "./benchmark";
import {
  getMetricDefinition,
  performanceCategories,
  type PerformanceCategory,
} from "./metrics";

export const PERFORMANCE_SCORE_METHOD_VERSION =
  "performance-score-v1.0.0-experimental";

export const performanceCategoryWeights: Readonly<
  Record<PerformanceCategory, number>
> = {
  lane_execution: 0.2,
  resource_efficiency: 0.2,
  combat_impact: 0.25,
  map_objective_impact: 0.15,
  vision_information: 0.1,
  decision_consistency: 0.1,
};

export interface PerformanceMetricInput extends BenchmarkMetricResult {
  evidenceId: string;
}

export interface PerformanceCategoryScore {
  category: PerformanceCategory;
  score: number;
  baseWeight: number;
  appliedWeight: number;
  evidenceCount: number;
  evidenceIds: readonly string[];
  confidenceNumeric: number;
  minimumEffectiveSample: number;
}

export interface PerformanceScoreComputed {
  status: "computed";
  visibility: "private";
  score: number;
  confidenceNumeric: number;
  confidence: "low" | "medium" | "high";
  availableWeight: number;
  categoryScores: readonly PerformanceCategoryScore[];
  sourceWindowMatches: number;
  methodologyVersion: typeof PERFORMANCE_SCORE_METHOD_VERSION;
  generatedAt: string;
  limitations: readonly string[];
}

export interface PerformanceScoreSuppressed {
  status: "suppressed";
  visibility: "private";
  reason:
    | "insufficient_categories"
    | "excessive_missing_weight"
    | "invalid_source_window";
  availableCategories: readonly PerformanceCategory[];
  missingCategories: readonly PerformanceCategory[];
  methodologyVersion: typeof PERFORMANCE_SCORE_METHOD_VERSION;
  generatedAt: string;
}

export type PerformanceScoreOutcome =
  PerformanceScoreComputed | PerformanceScoreSuppressed;

export interface PerformanceScoreOptions {
  generatedAt: string;
  sourceWindowMatches: number;
  minimumMetricConfidence?: number;
  minimumEvidencePerCategory?: number;
  minimumCategories?: number;
  maximumMissingWeight?: number;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function confidenceLevel(value: number): "low" | "medium" | "high" {
  if (value >= 0.8) return "high";
  if (value >= 0.6) return "medium";
  return "low";
}

function validateUnitInterval(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${name} must be between 0 and 1`);
  }
}

function validateOptions(options: PerformanceScoreOptions): void {
  if (Number.isNaN(Date.parse(options.generatedAt))) {
    throw new TypeError("generatedAt must be an ISO-compatible date-time");
  }
  if (
    !Number.isInteger(options.sourceWindowMatches) ||
    options.sourceWindowMatches < 1 ||
    options.sourceWindowMatches > 50
  ) {
    throw new RangeError("sourceWindowMatches must be an integer from 1 to 50");
  }
}

export function calculatePerformanceScore(
  metrics: readonly PerformanceMetricInput[],
  options: PerformanceScoreOptions,
): PerformanceScoreOutcome {
  validateOptions(options);
  const minimumMetricConfidence = options.minimumMetricConfidence ?? 0.6;
  const minimumEvidencePerCategory = options.minimumEvidencePerCategory ?? 2;
  const minimumCategories = options.minimumCategories ?? 4;
  const maximumMissingWeight = options.maximumMissingWeight ?? 0.3;
  validateUnitInterval(minimumMetricConfidence, "minimumMetricConfidence");
  validateUnitInterval(maximumMissingWeight, "maximumMissingWeight");

  if (
    !Number.isInteger(minimumEvidencePerCategory) ||
    minimumEvidencePerCategory < 1
  ) {
    throw new RangeError("minimumEvidencePerCategory must be positive");
  }
  if (
    !Number.isInteger(minimumCategories) ||
    minimumCategories < 1 ||
    minimumCategories > performanceCategories.length
  ) {
    throw new RangeError("minimumCategories is outside the category count");
  }

  const evidenceIds = new Set<string>();
  for (const metric of metrics) {
    if (!metric.evidenceId) {
      throw new TypeError("evidenceId is required");
    }
    if (evidenceIds.has(metric.evidenceId)) {
      throw new TypeError("evidenceId must be unique within a score");
    }
    evidenceIds.add(metric.evidenceId);
  }

  const categoryScores: PerformanceCategoryScore[] = [];
  for (const category of performanceCategories) {
    const eligible = metrics.filter(
      (metric) =>
        getMetricDefinition(metric.metricKey).category === category &&
        Number.isFinite(metric.percentile) &&
        metric.percentile >= 0 &&
        metric.percentile <= 100 &&
        Number.isFinite(metric.confidenceNumeric) &&
        metric.confidenceNumeric >= minimumMetricConfidence &&
        metric.effectiveSampleSize >= 500,
    );

    if (eligible.length < minimumEvidencePerCategory) continue;

    const confidenceTotal = eligible.reduce(
      (sum, metric) => sum + metric.confidenceNumeric,
      0,
    );
    const score = eligible.reduce(
      (sum, metric) => sum + metric.percentile * metric.confidenceNumeric,
      0,
    );

    categoryScores.push({
      category,
      score: round(score / confidenceTotal, 2),
      baseWeight: performanceCategoryWeights[category],
      appliedWeight: 0,
      evidenceCount: eligible.length,
      evidenceIds: eligible.map((metric) => metric.evidenceId).sort(),
      confidenceNumeric: round(confidenceTotal / eligible.length),
      minimumEffectiveSample: Math.min(
        ...eligible.map((metric) => metric.effectiveSampleSize),
      ),
    });
  }

  const available = new Set(categoryScores.map((score) => score.category));
  const missingCategories = performanceCategories.filter(
    (category) => !available.has(category),
  );
  const availableWeight = round(
    categoryScores.reduce((sum, score) => sum + score.baseWeight, 0),
  );

  if (categoryScores.length < minimumCategories) {
    return {
      status: "suppressed",
      visibility: "private",
      reason: "insufficient_categories",
      availableCategories: categoryScores.map((score) => score.category),
      missingCategories,
      methodologyVersion: PERFORMANCE_SCORE_METHOD_VERSION,
      generatedAt: options.generatedAt,
    };
  }

  if (1 - availableWeight > maximumMissingWeight + Number.EPSILON) {
    return {
      status: "suppressed",
      visibility: "private",
      reason: "excessive_missing_weight",
      availableCategories: categoryScores.map((score) => score.category),
      missingCategories,
      methodologyVersion: PERFORMANCE_SCORE_METHOD_VERSION,
      generatedAt: options.generatedAt,
    };
  }

  const weightedScore = categoryScores.reduce(
    (sum, category) => sum + category.score * category.baseWeight,
    0,
  );
  const weightedConfidence = categoryScores.reduce(
    (sum, category) => sum + category.confidenceNumeric * category.baseWeight,
    0,
  );
  const completedCategories = categoryScores.map((category) => ({
    ...category,
    appliedWeight: round(category.baseWeight / availableWeight),
  }));
  const confidenceNumeric = round(
    clamp(
      (weightedConfidence / availableWeight) * (0.7 + 0.3 * availableWeight),
      0,
      1,
    ),
  );

  return {
    status: "computed",
    visibility: "private",
    score: round(clamp(weightedScore / availableWeight, 0, 100), 2),
    confidenceNumeric,
    confidence: confidenceLevel(confidenceNumeric),
    availableWeight,
    categoryScores: completedCategories,
    sourceWindowMatches: options.sourceWindowMatches,
    methodologyVersion: PERFORMANCE_SCORE_METHOD_VERSION,
    generatedAt: options.generatedAt,
    limitations: [
      "Private experimental score based on observable post-game metrics only.",
      "Match result has no direct score component.",
      "The score is not MMR, Elo, deserved rank, or a causal evaluation.",
      "Missing eligible categories are reweighted only within the declared limit.",
    ],
  };
}
