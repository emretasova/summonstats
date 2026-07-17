export const ANALYTICS_STORE_DECISION_VERSION =
  "analytics-store-decision-v1.0.0";

export interface MonthlyPostgresReview {
  month: string;
  postgresSloMet: boolean;
  indexingReviewed: boolean;
  partitioningReviewed: boolean;
  projectionStrategyReviewed: boolean;
  queryP95Ms: number;
  projectionLagSeconds: number;
  storageGb: number;
}

function validateReview(review: MonthlyPostgresReview): void {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/u.test(review.month)) {
    throw new Error("invalid_review_month");
  }
  for (const value of [
    review.queryP95Ms,
    review.projectionLagSeconds,
    review.storageGb,
  ]) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error("invalid_analytics_measurement");
    }
  }
}

export function evaluateAnalyticsStore(
  reviews: readonly MonthlyPostgresReview[],
) {
  reviews.forEach(validateReview);
  const ordered = [...reviews].sort((left, right) =>
    left.month.localeCompare(right.month),
  );
  const latest = ordered.slice(-2);
  const fullyOptimized = latest.every(
    (review) =>
      review.indexingReviewed &&
      review.partitioningReviewed &&
      review.projectionStrategyReviewed,
  );
  const consecutiveFailures =
    latest.length === 2 && latest.every((review) => !review.postgresSloMet);

  return {
    version: ANALYTICS_STORE_DECISION_VERSION,
    state:
      consecutiveFailures && fullyOptimized
        ? ("reconsider_analytics_store" as const)
        : ("stay_on_postgres" as const),
    reviewedMonths: latest.map((review) => review.month),
    reason:
      consecutiveFailures && fullyOptimized
        ? "two_optimized_months_missed_slo"
        : "insufficient_measured_evidence",
    automaticVendorSelection: false as const,
  };
}
