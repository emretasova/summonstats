import {
  assertManifestAllowed,
  frontendReviewAssets,
  type UiDataMode,
} from "@summonstats/static-data";
import { getActiveDesignProfile } from "@summonstats/ui";
import type { Metadata } from "next";

import type { Locale } from "@summonstats/contracts";

export const siteMetadata: Metadata = {
  title: {
    default: "SummonStats — Evidence-first League analytics",
    template: "%s · SummonStats",
  },
  description:
    "Role-aware player tracking, champion specialist discovery, matchup intelligence and evidence-first match review.",
  applicationName: "SummonStats",
  robots: { index: false, follow: false },
};

export function getConfiguredDataMode(fallback: UiDataMode): UiDataMode {
  const configured = process.env.NEXT_PUBLIC_DATA_MODE;
  if (
    configured === "demo" ||
    configured === "local_development" ||
    configured === "public" ||
    configured === "account"
  ) {
    return configured;
  }
  return fallback;
}

export function getDocumentAttributes(locale: Locale, dataMode: UiDataMode) {
  assertManifestAllowed(
    frontendReviewAssets,
    dataMode,
    process.env.NODE_ENV === "production",
  );
  const designProfile = getActiveDesignProfile();
  return {
    lang: locale,
    "data-scroll-behavior": "smooth",
    "data-design": designProfile.id,
    "data-ui-mode": dataMode,
  } as const;
}
