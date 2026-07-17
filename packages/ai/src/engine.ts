import { buildDeterministicExplanation } from "./fallback";
import { validateProviderExplanationResponse } from "./response-validation";
import { sha256, stableJson } from "./stores";
import {
  AI_PROMPT_VERSION,
  AI_RESPONSE_SCHEMA_VERSION,
  type CanonicalExplanationRequest,
  type CoachingExplanationDocument,
  type CoachingExplanationOutcome,
  type CoachingExplanationProvider,
  type ExplanationBudgetLedger,
  type ExplanationCache,
  type ExplanationFallbackReason,
  type ProviderUsage,
} from "./types";

export interface CoachingExplanationEngineConfig {
  provider?: CoachingExplanationProvider;
  cache: ExplanationCache;
  budgetLedger: ExplanationBudgetLedger;
  promptVersion?: string;
  providerPolicyVersion: string;
  timeoutMs: number;
  maxOutputTokens: number;
  reservedCostMicros: number;
  maxActualCostMicros: number;
  providerCacheTtlMs: number;
  fallbackCacheTtlMs: number;
  now?: () => Date;
}

export interface ExplainInput {
  subjectHash: string;
  request: CanonicalExplanationRequest;
}

function zeroUsage(): ProviderUsage {
  return { inputTokens: 0, outputTokens: 0, costMicros: 0 };
}

function assertUsage(value: ProviderUsage) {
  for (const item of [
    value.inputTokens,
    value.outputTokens,
    value.costMicros,
  ]) {
    if (!Number.isInteger(item) || item < 0) {
      throw new TypeError("Provider usage must use non-negative integers.");
    }
  }
}

function createDocument(input: {
  request: CanonicalExplanationRequest;
  response: ReturnType<typeof buildDeterministicExplanation>;
  promptVersion: string;
  providerId: string;
  modelId: string;
  generatedAt: Date;
}): CoachingExplanationDocument {
  return {
    schemaVersion: AI_RESPONSE_SCHEMA_VERSION,
    locale: input.request.locale,
    summary: input.response.summary,
    blocks: input.response.blocks,
    limitations: input.response.limitations,
    promptVersion: input.promptVersion,
    providerId: input.providerId,
    modelId: input.modelId,
    generatedAt: input.generatedAt.toISOString(),
  };
}

export function createCoachingExplanationEngine(
  config: CoachingExplanationEngineConfig,
) {
  if (
    !Number.isInteger(config.timeoutMs) ||
    config.timeoutMs < 1 ||
    !Number.isInteger(config.maxOutputTokens) ||
    config.maxOutputTokens < 1 ||
    !Number.isInteger(config.reservedCostMicros) ||
    config.reservedCostMicros < 0 ||
    !Number.isInteger(config.maxActualCostMicros) ||
    config.maxActualCostMicros < 0 ||
    config.reservedCostMicros < config.maxActualCostMicros ||
    config.providerCacheTtlMs < 1 ||
    config.fallbackCacheTtlMs < 1
  ) {
    throw new RangeError("AI engine limits are invalid.");
  }
  const inFlight = new Map<string, Promise<CoachingExplanationOutcome>>();
  const promptVersion = config.promptVersion ?? AI_PROMPT_VERSION;
  const now = config.now ?? (() => new Date());

  async function fallback(input: {
    request: CanonicalExplanationRequest;
    cacheKey: string;
    inputHash: string;
    reason: ExplanationFallbackReason;
    usage?: ProviderUsage;
  }): Promise<CoachingExplanationOutcome> {
    const generatedAt = now();
    const response = buildDeterministicExplanation(input.request);
    const outcome: CoachingExplanationOutcome = {
      mode: "fallback",
      delivery: "generated",
      cacheKey: input.cacheKey,
      inputHash: input.inputHash,
      document: createDocument({
        request: input.request,
        response,
        promptVersion,
        providerId: "summonstats-deterministic",
        modelId: "deterministic-fallback-v1",
        generatedAt,
      }),
      usage: input.usage ?? zeroUsage(),
      fallbackReason: input.reason,
    };
    await config.cache.set(
      input.cacheKey,
      outcome,
      new Date(generatedAt.getTime() + config.fallbackCacheTtlMs),
    );
    return outcome;
  }

  async function generate(
    input: ExplainInput,
    cacheKey: string,
    inputHash: string,
  ): Promise<CoachingExplanationOutcome> {
    if (!/^[a-f0-9]{64}$/.test(input.subjectHash)) {
      throw new TypeError("subjectHash must be a lowercase SHA-256 digest");
    }
    const provider = config.provider;
    if (!provider) {
      return fallback({
        request: input.request,
        cacheKey,
        inputHash,
        reason: "provider_unavailable",
      });
    }
    const authorization = await config.budgetLedger.authorize({
      subjectHash: input.subjectHash,
      requestHash: cacheKey,
      reservedCostMicros: config.reservedCostMicros,
      now: now(),
    });
    if (!authorization.allowed) {
      return fallback({
        request: input.request,
        cacheKey,
        inputHash,
        reason: "cost_denied",
      });
    }

    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, config.timeoutMs);
    try {
      const result = await provider.generate(input.request, {
        signal: controller.signal,
        maxOutputTokens: config.maxOutputTokens,
      });
      assertUsage(result.usage);
      await config.budgetLedger.settle(
        authorization.reservationId,
        result.usage.costMicros,
      );
      if (
        result.usage.outputTokens > config.maxOutputTokens ||
        result.usage.costMicros > config.maxActualCostMicros
      ) {
        return fallback({
          request: input.request,
          cacheKey,
          inputHash,
          reason: "cost_denied",
          usage: result.usage,
        });
      }
      let response;
      try {
        response = validateProviderExplanationResponse(
          input.request,
          result.output,
        );
      } catch {
        return fallback({
          request: input.request,
          cacheKey,
          inputHash,
          reason: "invalid_response",
          usage: result.usage,
        });
      }
      const generatedAt = now();
      const outcome: CoachingExplanationOutcome = {
        mode: "provider",
        delivery: "generated",
        cacheKey,
        inputHash,
        document: createDocument({
          request: input.request,
          response,
          promptVersion,
          providerId: provider.providerId,
          modelId: provider.modelId,
          generatedAt,
        }),
        usage: result.usage,
      };
      await config.cache.set(
        cacheKey,
        outcome,
        new Date(generatedAt.getTime() + config.providerCacheTtlMs),
      );
      return outcome;
    } catch {
      await config.budgetLedger.release(authorization.reservationId);
      return fallback({
        request: input.request,
        cacheKey,
        inputHash,
        reason: timedOut ? "provider_timeout" : "provider_error",
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  return async function explain(
    input: ExplainInput,
  ): Promise<CoachingExplanationOutcome> {
    const inputHash = sha256(stableJson(input.request));
    const cacheKey = sha256(
      stableJson({
        inputHash,
        promptVersion,
        providerPolicyVersion: config.providerPolicyVersion,
        responseSchemaVersion: AI_RESPONSE_SCHEMA_VERSION,
      }),
    );
    const cached = await config.cache.get(cacheKey, now());
    if (cached) return { ...cached, delivery: "cache" };
    const current = inFlight.get(cacheKey);
    if (current) return current;
    const promise = generate(input, cacheKey, inputHash).finally(() => {
      inFlight.delete(cacheKey);
    });
    inFlight.set(cacheKey, promise);
    return promise;
  };
}
