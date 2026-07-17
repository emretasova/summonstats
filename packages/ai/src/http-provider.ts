import type {
  CanonicalExplanationRequest,
  CoachingExplanationProvider,
  CoachingExplanationProviderResult,
} from "./types";

export interface StructuredHttpProviderConfig {
  providerId: string;
  modelId: string;
  endpoint: string;
  allowedOrigins: readonly string[];
  authorizationToken: string;
  maximumResponseBytes?: number;
  allowInsecureLoopback?: boolean;
  fetchImplementation?: typeof fetch;
}

export class StructuredHttpProviderError extends Error {
  constructor(
    readonly code:
      | "invalid_configuration"
      | "upstream_rejected"
      | "invalid_content_type"
      | "response_too_large"
      | "invalid_envelope",
    readonly retryable: boolean,
  ) {
    super(`Structured HTTP provider failed: ${code}`);
    this.name = "StructuredHttpProviderError";
  }
}

function validateConfig(config: StructuredHttpProviderConfig): URL {
  let endpoint: URL;
  try {
    endpoint = new URL(config.endpoint);
  } catch {
    throw new StructuredHttpProviderError("invalid_configuration", false);
  }
  const loopback =
    endpoint.hostname === "localhost" || endpoint.hostname === "127.0.0.1";
  if (
    endpoint.username ||
    endpoint.password ||
    (endpoint.protocol !== "https:" &&
      !(loopback && config.allowInsecureLoopback)) ||
    !config.allowedOrigins.includes(endpoint.origin) ||
    config.authorizationToken.length < 16 ||
    config.authorizationToken.length > 512
  ) {
    throw new StructuredHttpProviderError("invalid_configuration", false);
  }
  return endpoint;
}

function parseUsage(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !Object.hasOwn(value, "inputTokens") ||
    !Object.hasOwn(value, "outputTokens") ||
    !Object.hasOwn(value, "costMicros")
  ) {
    throw new StructuredHttpProviderError("invalid_envelope", false);
  }
  const usage = value as Record<string, unknown>;
  if (
    !Number.isInteger(usage.inputTokens) ||
    !Number.isInteger(usage.outputTokens) ||
    !Number.isInteger(usage.costMicros) ||
    (usage.inputTokens as number) < 0 ||
    (usage.outputTokens as number) < 0 ||
    (usage.costMicros as number) < 0
  ) {
    throw new StructuredHttpProviderError("invalid_envelope", false);
  }
  return {
    inputTokens: usage.inputTokens as number,
    outputTokens: usage.outputTokens as number,
    costMicros: usage.costMicros as number,
  };
}

export function createStructuredHttpProvider(
  config: StructuredHttpProviderConfig,
): CoachingExplanationProvider {
  const endpoint = validateConfig(config);
  const fetchImplementation = config.fetchImplementation ?? fetch;
  const maximumResponseBytes = config.maximumResponseBytes ?? 64 * 1024;
  if (maximumResponseBytes < 1_024 || maximumResponseBytes > 256 * 1024) {
    throw new StructuredHttpProviderError("invalid_configuration", false);
  }
  return {
    providerId: config.providerId,
    modelId: config.modelId,
    async generate(
      request: CanonicalExplanationRequest,
      context,
    ): Promise<CoachingExplanationProviderResult> {
      const response = await fetchImplementation(endpoint, {
        method: "POST",
        redirect: "error",
        signal: context.signal,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${config.authorizationToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: config.modelId,
          maxOutputTokens: context.maxOutputTokens,
          responseSchemaVersion: "ai-explanation-response-v1",
          request,
        }),
      });
      if (!response.ok) {
        throw new StructuredHttpProviderError(
          "upstream_rejected",
          response.status === 408 ||
            response.status === 429 ||
            response.status >= 500,
        );
      }
      if (
        !response.headers
          .get("content-type")
          ?.toLowerCase()
          .startsWith("application/json")
      ) {
        throw new StructuredHttpProviderError("invalid_content_type", false);
      }
      const declaredLength = Number(response.headers.get("content-length"));
      if (
        Number.isFinite(declaredLength) &&
        declaredLength > maximumResponseBytes
      ) {
        throw new StructuredHttpProviderError("response_too_large", false);
      }
      const body = await response.text();
      if (new TextEncoder().encode(body).byteLength > maximumResponseBytes) {
        throw new StructuredHttpProviderError("response_too_large", false);
      }
      let envelope: unknown;
      try {
        envelope = JSON.parse(body);
      } catch {
        throw new StructuredHttpProviderError("invalid_envelope", false);
      }
      if (
        typeof envelope !== "object" ||
        envelope === null ||
        Array.isArray(envelope) ||
        !Object.hasOwn(envelope, "output") ||
        !Object.hasOwn(envelope, "usage") ||
        Object.keys(envelope).some((key) => key !== "output" && key !== "usage")
      ) {
        throw new StructuredHttpProviderError("invalid_envelope", false);
      }
      const record = envelope as Record<string, unknown>;
      return { output: record.output, usage: parseUsage(record.usage) };
    },
  };
}
