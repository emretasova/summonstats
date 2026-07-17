import { createHash } from "node:crypto";

import type { RiotEndpointKey } from "./endpoint-registry.js";

export const RIOT_RATE_BUDGET_VERSION = "riot-budget-v1.0.0";

export interface RiotBudgetWindow {
  limit: number;
  windowSeconds: number;
}

export interface RiotBudgetDecision {
  allowed: boolean;
  retryAfterMs: number;
  remaining: number;
}

export interface RiotAtomicBudgetStore {
  consume(input: {
    key: string;
    limit: number;
    windowMs: number;
    nowMs: number;
  }): Promise<RiotBudgetDecision>;
  pause(input: { key: string; untilMs: number; nowMs: number }): Promise<void>;
}

export class RiotBudgetUnavailableError extends Error {
  constructor() {
    super("Distributed Riot rate budget is unavailable.");
    this.name = "RiotBudgetUnavailableError";
  }
}

export class RiotBudgetExceededError extends Error {
  constructor(readonly retryAfterMs: number) {
    super("Distributed Riot rate budget is exhausted.");
    this.name = "RiotBudgetExceededError";
  }
}

export interface RiotRateBudgetOptions {
  store: RiotAtomicBudgetStore;
  applicationWindows: readonly RiotBudgetWindow[];
  methodWindows: Partial<Record<RiotEndpointKey, readonly RiotBudgetWindow[]>>;
  now?: () => number;
  namespace?: string;
}

function validateWindow(window: RiotBudgetWindow) {
  if (
    !Number.isInteger(window.limit) ||
    window.limit < 1 ||
    window.limit > 1_000_000 ||
    !Number.isInteger(window.windowSeconds) ||
    window.windowSeconds < 1 ||
    window.windowSeconds > 86_400
  ) {
    throw new Error("Invalid Riot rate-budget window.");
  }
}

function keyPart(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 24);
}

export function createRiotRateBudget(options: RiotRateBudgetOptions) {
  if (options.applicationWindows.length === 0) {
    throw new Error("At least one application rate window is required.");
  }
  options.applicationWindows.forEach(validateWindow);
  Object.values(options.methodWindows).forEach((windows) =>
    windows?.forEach(validateWindow),
  );
  const now = options.now ?? Date.now;
  const namespace = options.namespace ?? "summonstats:riot-budget:v1";

  function windowKey(
    scope: "application" | "method",
    route: string,
    method: RiotEndpointKey,
    window: RiotBudgetWindow,
  ): string {
    return [
      namespace,
      scope,
      keyPart(route),
      scope === "method" ? keyPart(method) : "all",
      `${String(window.limit)}-${String(window.windowSeconds)}`,
    ].join(":");
  }

  async function consume(
    scope: "application" | "method",
    route: string,
    method: RiotEndpointKey,
    windows: readonly RiotBudgetWindow[],
  ) {
    for (const window of windows) {
      const key = windowKey(scope, route, method, window);
      let decision: RiotBudgetDecision;
      try {
        decision = await options.store.consume({
          key,
          limit: window.limit,
          windowMs: window.windowSeconds * 1000,
          nowMs: now(),
        });
      } catch {
        throw new RiotBudgetUnavailableError();
      }
      if (!decision.allowed) {
        throw new RiotBudgetExceededError(decision.retryAfterMs);
      }
    }
  }

  return {
    async acquire(input: { route: string; method: RiotEndpointKey }) {
      await consume(
        "application",
        input.route,
        input.method,
        options.applicationWindows,
      );
      await consume(
        "method",
        input.route,
        input.method,
        options.methodWindows[input.method] ?? [],
      );
    },
    async pause(input: {
      route: string;
      method: RiotEndpointKey;
      retryAfterSeconds: number;
    }) {
      if (
        !Number.isInteger(input.retryAfterSeconds) ||
        input.retryAfterSeconds < 0 ||
        input.retryAfterSeconds > 86_400
      ) {
        throw new Error("Invalid Riot retry-after duration.");
      }
      const current = now();
      const untilMs = current + input.retryAfterSeconds * 1000;
      const keys = [
        ...options.applicationWindows.map((window) =>
          windowKey("application", input.route, input.method, window),
        ),
        ...(options.methodWindows[input.method] ?? []).map((window) =>
          windowKey("method", input.route, input.method, window),
        ),
      ];
      try {
        await Promise.all(
          keys.map((key) =>
            options.store.pause({ key, untilMs, nowMs: current }),
          ),
        );
      } catch {
        throw new RiotBudgetUnavailableError();
      }
    },
  };
}
