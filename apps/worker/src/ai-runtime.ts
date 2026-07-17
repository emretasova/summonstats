import {
  createCoachingExplanationEngine,
  createStructuredHttpProvider,
  type ExplanationBudgetLedger,
  type ExplanationCache,
} from "@summonstats/ai";

import {
  createAiExplanationProcessor,
  type AiExplanationWorkerRepository,
} from "./ai-explanation";

type Environment = Record<string, string | undefined>;

export type AiExplanationRuntimeConfig =
  | { mode: "disabled" }
  | {
      mode: "deterministic";
      enabledLocales: ReadonlySet<"en" | "tr">;
      rolloutPercentage: number;
      providerPolicyVersion: string;
    }
  | {
      mode: "http";
      enabledLocales: ReadonlySet<"en" | "tr">;
      rolloutPercentage: number;
      providerPolicyVersion: string;
      providerId: string;
      modelId: string;
      endpoint: string;
      allowedOrigins: string[];
      authorizationToken: string;
    };

function required(env: Environment, name: string) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is required for AI explanation mode.`);
  return value;
}

function parseLocales(value: string) {
  const locales = new Set(value.split(",").map((item) => item.trim()));
  if (
    locales.size < 1 ||
    [...locales].some((locale) => locale !== "en" && locale !== "tr")
  ) {
    throw new Error("AI_EXPLANATION_LOCALES must contain only en and/or tr.");
  }
  return locales as ReadonlySet<"en" | "tr">;
}

function parseRollout(value: string) {
  const rollout = Number(value);
  if (!Number.isInteger(rollout) || rollout < 0 || rollout > 100) {
    throw new Error("AI_EXPLANATION_ROLLOUT_PERCENT must be from 0 to 100.");
  }
  return rollout;
}

export function readAiExplanationRuntimeConfig(
  env: Environment = process.env,
): AiExplanationRuntimeConfig {
  const mode = env.AI_EXPLANATION_MODE?.trim() || "disabled";
  if (mode === "disabled") return { mode: "disabled" };
  if (mode !== "deterministic" && mode !== "http") {
    throw new Error(
      "AI_EXPLANATION_MODE must be disabled, deterministic, or http.",
    );
  }
  const shared = {
    enabledLocales: parseLocales(required(env, "AI_EXPLANATION_LOCALES")),
    rolloutPercentage: parseRollout(
      required(env, "AI_EXPLANATION_ROLLOUT_PERCENT"),
    ),
    providerPolicyVersion: required(env, "AI_PROVIDER_POLICY_VERSION"),
  };
  if (mode === "deterministic") return { mode, ...shared };
  if (required(env, "AI_PROVIDER_DATA_CONTROLS_ACKNOWLEDGED") !== "true") {
    throw new Error(
      "HTTP AI mode requires acknowledged no-training/retention controls.",
    );
  }
  const privacyReviewVersion = required(
    env,
    "AI_PROVIDER_PRIVACY_REVIEW_VERSION",
  );
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(privacyReviewVersion)) {
    throw new Error("AI_PROVIDER_PRIVACY_REVIEW_VERSION is invalid.");
  }
  const endpoint = required(env, "AI_PROVIDER_ENDPOINT");
  let origin: string;
  try {
    origin = new URL(endpoint).origin;
  } catch {
    throw new Error("AI_PROVIDER_ENDPOINT must be an absolute URL.");
  }
  const allowedOrigins = required(env, "AI_PROVIDER_ALLOWED_ORIGINS")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (!allowedOrigins.includes(origin)) {
    throw new Error(
      "AI provider endpoint origin must be explicitly allowlisted.",
    );
  }
  return {
    mode,
    ...shared,
    providerId: required(env, "AI_PROVIDER_ID"),
    modelId: required(env, "AI_PROVIDER_MODEL_ID"),
    endpoint,
    allowedOrigins,
    authorizationToken: required(env, "AI_PROVIDER_AUTH_TOKEN"),
  };
}

export interface AiExplanationRuntimeDependencies {
  repository: AiExplanationWorkerRepository;
  cache: ExplanationCache;
  budgetLedger: ExplanationBudgetLedger;
  fetchImplementation?: typeof fetch;
  now?: () => Date;
}

function rolloutBucket(subjectHash: string) {
  return Number.parseInt(subjectHash.slice(0, 8), 16) % 100;
}

export function createAiExplanationRuntime(
  config: AiExplanationRuntimeConfig,
  dependencies?: AiExplanationRuntimeDependencies,
) {
  if (config.mode === "disabled") return null;
  if (!dependencies) {
    throw new Error(
      "Enabled AI explanation mode requires explicit cache, budget, and repository adapters.",
    );
  }
  const common = {
    cache: dependencies.cache,
    budgetLedger: dependencies.budgetLedger,
    timeoutMs: 8_000,
    maxOutputTokens: 600,
    reservedCostMicros: 50_000,
    maxActualCostMicros: 50_000,
    providerCacheTtlMs: 7 * 24 * 60 * 60 * 1_000,
    fallbackCacheTtlMs: 60_000,
    now: dependencies.now,
  };
  const fallback = createCoachingExplanationEngine({
    ...common,
    providerPolicyVersion: `${config.providerPolicyVersion}:fallback`,
  });
  const provider =
    config.mode === "http"
      ? createStructuredHttpProvider({
          providerId: config.providerId,
          modelId: config.modelId,
          endpoint: config.endpoint,
          allowedOrigins: config.allowedOrigins,
          authorizationToken: config.authorizationToken,
          fetchImplementation: dependencies.fetchImplementation,
        })
      : undefined;
  const enabled = createCoachingExplanationEngine({
    ...common,
    ...(provider ? { provider } : {}),
    providerPolicyVersion: config.providerPolicyVersion,
  });
  return createAiExplanationProcessor(
    dependencies.repository,
    async (input) => {
      if (
        !config.enabledLocales.has(input.request.locale) ||
        rolloutBucket(input.subjectHash) >= config.rolloutPercentage
      ) {
        return fallback(input);
      }
      return enabled(input);
    },
    { now: dependencies.now },
  );
}
