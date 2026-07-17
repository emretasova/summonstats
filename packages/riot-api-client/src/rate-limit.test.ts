import { describe, expect, it } from "vitest";

import {
  classifyRiotHttpFailure,
  fullJitterDelayMs,
  parseRateLimitType,
  parseRetryAfterSeconds,
} from "./rate-limit.js";

describe("Riot HTTP coordination", () => {
  it("reads Retry-After without assuming a JSON error body", () => {
    expect(parseRetryAfterSeconds({ "retry-after": "7" })).toBe(7);
    expect(
      parseRetryAfterSeconds({ "Retry-After": "tomorrow" }),
    ).toBeUndefined();
  });

  it("classifies documented rate-limit scopes and unknown service throttles", () => {
    expect(parseRateLimitType({ "x-rate-limit-type": "method" })).toBe(
      "method",
    );
    expect(parseRateLimitType({})).toBe("unknown_upstream");
  });

  it("pauses the affected budget on 429", () => {
    expect(
      classifyRiotHttpFailure(429, {
        "Retry-After": "12",
        "X-Rate-Limit-Type": "application",
      }),
    ).toEqual({
      kind: "rate_limited",
      retryable: true,
      pauseBudget: true,
      retryAfterSeconds: 12,
      rateLimitType: "application",
    });
  });

  it("separates retryable and terminal upstream failures", () => {
    expect(classifyRiotHttpFailure(408).retryable).toBe(true);
    expect(classifyRiotHttpFailure(503).retryable).toBe(true);
    expect(classifyRiotHttpFailure(404).retryable).toBe(false);
  });

  it("supports deterministic full-jitter tests", () => {
    expect(
      fullJitterDelayMs(3, { baseMs: 100, capMs: 5_000, random: () => 0.5 }),
    ).toBe(400);
    expect(() => fullJitterDelayMs(0, { random: () => Number.NaN })).toThrow(
      RangeError,
    );
  });
});
