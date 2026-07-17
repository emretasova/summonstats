import { describe, expect, it } from "vitest";

import {
  evaluateAnalyticsStore,
  type MonthlyPostgresReview,
} from "./analytics-store";

function review(
  month: string,
  postgresSloMet: boolean,
  optimized = true,
): MonthlyPostgresReview {
  return {
    month,
    postgresSloMet,
    indexingReviewed: optimized,
    partitioningReviewed: optimized,
    projectionStrategyReviewed: optimized,
    queryP95Ms: postgresSloMet ? 250 : 1400,
    projectionLagSeconds: postgresSloMet ? 15 : 260,
    storageGb: 80,
  };
}

describe("analytics store decision", () => {
  it("stays on PostgreSQL without two consecutive measured failures", () => {
    expect(
      evaluateAnalyticsStore([
        review("2026-05", false),
        review("2026-06", true),
      ]),
    ).toMatchObject({
      state: "stay_on_postgres",
      reason: "insufficient_measured_evidence",
    });
  });

  it("requires optimization evidence before reconsidering", () => {
    expect(
      evaluateAnalyticsStore([
        review("2026-05", false),
        review("2026-06", false, false),
      ]).state,
    ).toBe("stay_on_postgres");
  });

  it("reconsiders only after two optimized consecutive misses", () => {
    expect(
      evaluateAnalyticsStore([
        review("2026-04", true),
        review("2026-05", false),
        review("2026-06", false),
      ]),
    ).toEqual({
      version: "analytics-store-decision-v1.0.0",
      state: "reconsider_analytics_store",
      reviewedMonths: ["2026-05", "2026-06"],
      reason: "two_optimized_months_missed_slo",
      automaticVendorSelection: false,
    });
  });

  it("rejects malformed measurements", () => {
    expect(() => evaluateAnalyticsStore([review("June-2026", false)])).toThrow(
      "invalid_review_month",
    );
    expect(() =>
      evaluateAnalyticsStore([
        { ...review("2026-06", false), queryP95Ms: Number.NaN },
      ]),
    ).toThrow("invalid_analytics_measurement");
  });
});
