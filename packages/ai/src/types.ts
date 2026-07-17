export const AI_REQUEST_SCHEMA_VERSION = "ai-explanation-request-v1" as const;
export const AI_RESPONSE_SCHEMA_VERSION = "ai-explanation-response-v1" as const;
export const AI_PROMPT_VERSION = "coaching-explanation-v1.0.0" as const;
export const AI_FALLBACK_VERSION = "deterministic-fallback-v1.0.0" as const;

export type AiLocale = "en" | "tr";
export type AiDetail = "concise" | "standard";
export type AiTone = "direct" | "supportive";
export type FindingSeverity = "positive" | "neutral" | "attention";
export type EvidenceReliability = "reliable" | "partial" | "approximate";

export interface ExplanationEvidence {
  factId: string;
  labelKey: string;
  value: number | string | boolean;
  unit?: string;
  reliability: EvidenceReliability;
}

export interface ExplanationFinding {
  findingId: string;
  category: string;
  severity: FindingSeverity;
  confidence: number;
  evidence: readonly ExplanationEvidence[];
  limitations: readonly string[];
  suggestedActionId?: string;
}

export interface ExplanationAction {
  actionId: string;
  label: string;
  findingIds: readonly string[];
}

export interface ExplanationGlossaryEntry {
  term: string;
  explanation: string;
}

export interface ExplanationRequestInput {
  reportId: string;
  locale: AiLocale;
  detail: AiDetail;
  tone: AiTone;
  findings: readonly ExplanationFinding[];
  actions?: readonly ExplanationAction[];
  glossary?: readonly ExplanationGlossaryEntry[];
}

export interface CanonicalExplanationRequest {
  schemaVersion: typeof AI_REQUEST_SCHEMA_VERSION;
  reportId: string;
  locale: AiLocale;
  detail: AiDetail;
  tone: AiTone;
  findings: Array<{
    findingId: string;
    category: string;
    severity: FindingSeverity;
    confidence: number;
    evidence: ExplanationEvidence[];
    limitations: string[];
    suggestedActionId?: string;
  }>;
  actions: Array<{
    actionId: string;
    label: string;
    findingIds: string[];
  }>;
  glossary: ExplanationGlossaryEntry[];
  policy: {
    evidenceRequired: true;
    numbersRequireEvidence: true;
    mayRecalculateFacts: false;
    mayInventActions: false;
    mayProfileIdentity: false;
  };
}

export interface ProviderExplanationBlock {
  findingId: string;
  title: string;
  explanation: string;
  evidenceFactIds: string[];
  uncertainty: string;
  actionId?: string;
}

export interface ProviderExplanationResponse {
  locale: AiLocale;
  summary: string;
  blocks: ProviderExplanationBlock[];
  limitations: string[];
}

export interface ProviderUsage {
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
}

export interface CoachingExplanationProviderResult {
  output: unknown;
  usage: ProviderUsage;
}

export interface CoachingExplanationProvider {
  readonly providerId: string;
  readonly modelId: string;
  generate(
    request: CanonicalExplanationRequest,
    context: { signal: AbortSignal; maxOutputTokens: number },
  ): Promise<CoachingExplanationProviderResult>;
}

export type ExplanationFallbackReason =
  | "provider_unavailable"
  | "provider_timeout"
  | "provider_error"
  | "invalid_response"
  | "cost_denied";

export interface CoachingExplanationDocument {
  schemaVersion: typeof AI_RESPONSE_SCHEMA_VERSION;
  locale: AiLocale;
  summary: string;
  blocks: ProviderExplanationBlock[];
  limitations: string[];
  promptVersion: string;
  providerId: string;
  modelId: string;
  generatedAt: string;
}

export interface CoachingExplanationOutcome {
  mode: "provider" | "fallback";
  delivery: "generated" | "cache";
  cacheKey: string;
  inputHash: string;
  document: CoachingExplanationDocument;
  usage: ProviderUsage;
  fallbackReason?: ExplanationFallbackReason;
}

export interface ExplanationCache {
  get(cacheKey: string, now: Date): Promise<CoachingExplanationOutcome | null>;
  set(
    cacheKey: string,
    value: CoachingExplanationOutcome,
    expiresAt: Date,
  ): Promise<void>;
}

export type BudgetDenialReason =
  "request_limit" | "subject_daily_limit" | "global_monthly_limit";

export type BudgetAuthorization =
  | { allowed: true; reservationId: string }
  | { allowed: false; reason: BudgetDenialReason };

export interface ExplanationBudgetLedger {
  authorize(input: {
    subjectHash: string;
    requestHash: string;
    reservedCostMicros: number;
    now: Date;
  }): Promise<BudgetAuthorization>;
  settle(reservationId: string, actualCostMicros: number): Promise<void>;
  release(reservationId: string): Promise<void>;
}
