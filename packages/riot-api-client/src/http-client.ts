import {
  buildRiotRequestUrl,
  riotEndpointRegistry,
  type BuildRiotUrlInput,
  type RiotEndpointKey,
} from "./endpoint-registry.js";
import { classifyRiotHttpFailure, type RiotHttpFailure } from "./rate-limit.js";

export const RIOT_HTTP_CLIENT_VERSION = "riot-http-v1.0.0";

export interface RiotBudgetGate {
  acquire(input: { route: string; method: RiotEndpointKey }): Promise<void>;
  pause(input: {
    route: string;
    method: RiotEndpointKey;
    retryAfterSeconds: number;
  }): Promise<void>;
}

export interface RiotHttpClientOptions {
  apiKey: string;
  budget: RiotBudgetGate;
  fetch?: typeof fetch;
  timeoutMs?: number;
  maxResponseBytes?: number;
}

export class RiotHttpError extends Error {
  constructor(
    readonly status: number,
    readonly failure: RiotHttpFailure,
  ) {
    super("Riot API request failed.");
    this.name = "RiotHttpError";
  }
}

function validateOptions(options: RiotHttpClientOptions) {
  if (!options.apiKey || /\s/.test(options.apiKey)) {
    throw new Error("A non-empty server-side Riot API key is required.");
  }
  const timeoutMs = options.timeoutMs ?? 8_000;
  const maxResponseBytes = options.maxResponseBytes ?? 8 * 1024 * 1024;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 250 || timeoutMs > 30_000) {
    throw new Error("Riot HTTP timeout must be between 250 and 30000 ms.");
  }
  if (
    !Number.isInteger(maxResponseBytes) ||
    maxResponseBytes < 1024 ||
    maxResponseBytes > 16 * 1024 * 1024
  ) {
    throw new Error("Riot response limit must be between 1 KiB and 16 MiB.");
  }
  return { timeoutMs, maxResponseBytes };
}

async function readBoundedJson(
  response: Response,
  maxResponseBytes: number,
): Promise<unknown> {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error("Riot API returned a non-JSON response.");
  }
  const body = await response.text();
  if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
    throw new Error("Riot API response exceeded the configured limit.");
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new Error("Riot API returned invalid JSON.");
  }
}

export function createRiotHttpClient(options: RiotHttpClientOptions) {
  const { timeoutMs, maxResponseBytes } = validateOptions(options);
  const transport = options.fetch ?? fetch;

  return {
    async request(input: BuildRiotUrlInput): Promise<unknown> {
      const definition = riotEndpointRegistry[input.endpoint];
      const url = buildRiotRequestUrl(input);
      await options.budget.acquire({
        route: url.hostname.split(".")[0] ?? "unknown",
        method: input.endpoint,
      });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      let response: Response;
      try {
        response = await transport(url, {
          method: definition.method,
          headers: {
            Accept: "application/json",
            "X-Riot-Token": options.apiKey,
          },
          redirect: "error",
          signal: controller.signal,
        });
      } catch (error) {
        if (controller.signal.aborted) {
          throw new RiotHttpError(408, {
            kind: "retryable_timeout",
            retryable: true,
            pauseBudget: false,
          });
        }
        throw new Error("Riot API transport failed.", { cause: error });
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        const failure = classifyRiotHttpFailure(
          response.status,
          response.headers,
        );
        if (failure.pauseBudget && failure.retryAfterSeconds !== undefined) {
          await options.budget.pause({
            route: url.hostname.split(".")[0] ?? "unknown",
            method: input.endpoint,
            retryAfterSeconds: failure.retryAfterSeconds,
          });
        }
        throw new RiotHttpError(response.status, failure);
      }

      return readBoundedJson(response, maxResponseBytes);
    },
  };
}
