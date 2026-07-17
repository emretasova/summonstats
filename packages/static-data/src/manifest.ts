import type { StaticAssetManifestEntry } from "./types";

export const frontendReviewAssets = [
  {
    assetKey: "summonstats-logo-source-v1",
    category: "brand_logo",
    source: "summonstats_original",
    sourceUrl: "graphics/logo.png",
    width: 2172,
    height: 724,
    checksum:
      "sha256-dec856295b694b9bb404f15b7eb1c1aa455085d1619f87e44471e9b2a6c3ac70",
    rightsReview: "review_only",
    reviewedAt: "2026-07-16",
  },
  {
    assetKey: "summonstats-logo-review-derivative-v1",
    category: "brand_logo",
    source: "summonstats_original",
    sourceUrl: "/brand/summonstats-logo.review.png",
    width: 1303,
    height: 155,
    byteBudget: 250_000,
    checksum:
      "sha256-be604ee9ac3703db46d37f930128a6dcd42030d09d6984781a6dd0f418edfcad",
    rightsReview: "review_only",
    reviewedAt: "2026-07-16",
  },
  {
    assetKey: "summonstats-landing-video-source-v1",
    category: "atmosphere_video",
    source: "summonstats_original",
    sourceUrl: "graphics/background-landing.mp4",
    width: 1920,
    height: 1080,
    byteBudget: 6_000_000,
    checksum:
      "sha256-ff6a9d5cb2c3cc80e34e312c594fa9180b84f257234937a411d769ee4fb384c5",
    rightsReview: "review_only",
    reviewedAt: "2026-07-16",
  },
] as const satisfies readonly StaticAssetManifestEntry[];
