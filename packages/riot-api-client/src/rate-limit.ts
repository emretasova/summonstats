export type HeaderRecord = Record<string, string | string[] | undefined>;
export type ReadableHeaders = Pick<Headers, "get"> | HeaderRecord;

export type RiotRateLimitType =
  "application" | "method" | "service" | "unknown_upstream";

export interface RiotHttpFailure {
  kind:
    | "rate_limited"
    | "retryable_timeout"
    | "retryable_upstream"
    | "terminal_upstream";
  retryable: boolean;
  pauseBudget: boolean;
  retryAfterSeconds?: number;
  rateLimitType?: RiotRateLimitType;
}

function readHeader(
  headers: ReadableHeaders,
  name: string,
): string | undefined {
  if ("get" in headers && typeof headers.get === "function") {
    return headers.get(name) ?? undefined;
  }

  const normalizedName = name.toLowerCase();
  const entry = Object.entries(headers).find(
    ([key]) => key.toLowerCase() === normalizedName,
  )?.[1];
  return Array.isArray(entry) ? entry[0] : entry;
}

export function parseRetryAfterSeconds(
  headers: ReadableHeaders,
): number | undefined {
  const value = readHeader(headers, "Retry-After")?.trim();
  if (!value || !/^\d+$/.test(value)) return undefined;

  const seconds = Number(value);
  return Number.isSafeInteger(seconds) ? seconds : undefined;
}

export function parseRateLimitType(
  headers: ReadableHeaders,
): RiotRateLimitType {
  const value = readHeader(headers, "X-Rate-Limit-Type")?.trim().toLowerCase();
  if (value === "application" || value === "method" || value === "service")
    return value;
  return "unknown_upstream";
}

export function classifyRiotHttpFailure(
  statusCode: number,
  headers: ReadableHeaders = {},
): RiotHttpFailure {
  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    throw new RangeError(
      "Riot failure classification requires an HTTP 4xx or 5xx status.",
    );
  }

  if (statusCode === 429) {
    return {
      kind: "rate_limited",
      retryable: true,
      pauseBudget: true,
      retryAfterSeconds: parseRetryAfterSeconds(headers),
      rateLimitType: parseRateLimitType(headers),
    };
  }

  if (statusCode === 408) {
    return { kind: "retryable_timeout", retryable: true, pauseBudget: false };
  }

  if (statusCode >= 500) {
    return { kind: "retryable_upstream", retryable: true, pauseBudget: false };
  }

  return { kind: "terminal_upstream", retryable: false, pauseBudget: false };
}

export function fullJitterDelayMs(
  attempt: number,
  options: { baseMs?: number; capMs?: number; random?: () => number } = {},
): number {
  if (!Number.isInteger(attempt) || attempt < 0)
    throw new RangeError("Attempt must be non-negative.");

  const baseMs = options.baseMs ?? 250;
  const capMs = options.capMs ?? 10_000;
  const random = options.random ?? Math.random;
  const sample = random();

  if (
    !Number.isFinite(baseMs) ||
    !Number.isFinite(capMs) ||
    !Number.isFinite(sample) ||
    baseMs < 0 ||
    capMs < 0 ||
    sample < 0 ||
    sample >= 1
  ) {
    throw new RangeError(
      "Jitter inputs must be within their documented ranges.",
    );
  }

  const upperBound = Math.min(capMs, baseMs * 2 ** attempt);
  return Math.floor(sample * upperBound);
}
