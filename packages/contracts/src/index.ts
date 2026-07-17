export * from "./platform.js";

import type { Platform } from "./platform.js";
export type Locale = "en" | "tr";
export type Confidence = "low" | "medium" | "high";
export type SourceClass = "riot_fact" | "derived" | "editorial";

export const RIOT_INGESTION_METHOD_VERSION = "riot-ingestion-v1.2.0" as const;

export interface MetricEnvelope<T> {
  value: T;
  unit?: string;
  sampleSize: number;
  effectiveSampleSize?: number;
  cohort: string;
  patches: string[];
  sourceClass: SourceClass;
  confidence: Confidence;
  methodologyVersion: string;
  generatedAt: string;
  limitations: string[];
}

export interface StructuredFinding {
  id: string;
  category: "laning" | "economy" | "combat" | "objectives" | "vision" | "build";
  severity: "positive" | "neutral" | "attention";
  title: string;
  summary: string;
  evidence: string[];
  time?: string;
  confidence: Confidence;
  ruleVersion: string;
  limitation?: string;
}

export interface SpecialistScoreComponents {
  playRate: number;
  adjustedWinRatePercentile: number;
  depth: number;
  roleConsistency: number;
  activity: number;
}

export interface SpecialistSummary {
  id: string;
  riotId: string;
  platform: Platform;
  champion: string;
  role: string;
  category: "Pure OTP" | "OTP" | "Champion Main";
  officialRank: string;
  score: number;
  confidence: Confidence;
  games: number;
  winRate: number;
}

export * from "./v1.js";
