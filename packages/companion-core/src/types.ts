export const COMPANION_POLICY_VERSION = "companion-policy-v1.0.0";
export const COMPANION_NORMALIZER_VERSION = "live-self-v1.0.0";
export const COMPANION_RECOMMENDATION_VERSION = "live-options-v1.0.0";
export const COMPANION_PAIRING_VERSION = "pairing-protocol-v1.0.0";
export const COMPANION_RELAY_SCHEMA_VERSION = "relay-self-delta-v1.0.0";

export const companionManualConditions = [
  "ahead",
  "even",
  "behind",
  "lane_priority",
  "no_lane_priority",
  "recall_window",
  "wave_pushing",
  "wave_neutral",
] as const;

export type CompanionManualCondition =
  (typeof companionManualConditions)[number];
export type CompanionLocale = "en" | "tr";
export type CompanionIntent = "safe" | "tempo" | "aggressive";

export interface CompanionGameState {
  gameMode: string;
  gameTimeSeconds: number;
  mapNumber: number;
  mapName: string;
}

export interface CompanionSelfState {
  level: number;
  currentGold: number;
  currentHealth: number;
  maxHealth: number;
  resourceValue: number;
  resourceMax: number;
  resourceType: string;
}

export interface CompanionSnapshot {
  schemaVersion: typeof COMPANION_NORMALIZER_VERSION;
  observedAt: string;
  game: CompanionGameState;
  self: CompanionSelfState;
  manualConditions: CompanionManualCondition[];
}

export interface CompanionRecommendation {
  intent: CompanionIntent;
  titleKey: string;
  reasonKey: string;
  requiredConditions: string[];
  risk: "low" | "medium" | "high";
  confidence: number;
  limitations: string[];
  ruleVersion: typeof COMPANION_RECOMMENDATION_VERSION;
}

export interface CompanionRelayDelta {
  schemaVersion: typeof COMPANION_RELAY_SCHEMA_VERSION;
  sequence: number;
  observedAt: string;
  game: CompanionGameState;
  self: CompanionSelfState;
  manualConditions: CompanionManualCondition[];
}

export interface PairingTicketRecord {
  version: typeof COMPANION_PAIRING_VERSION;
  ticketHash: string;
  createdAt: string;
  expiresAt: string;
  consumedAt: string | null;
}

export interface CreatedPairingTicket {
  ticket: string;
  record: PairingTicketRecord;
}

export interface PairingCryptoPort {
  randomBytes(length: number): Uint8Array;
  hashTicket(ticket: string): Promise<string>;
}
