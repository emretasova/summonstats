import { createHash, randomUUID } from "node:crypto";

import type {
  BudgetAuthorization,
  CoachingExplanationOutcome,
  ExplanationBudgetLedger,
  ExplanationCache,
} from "./types";

interface CacheEntry {
  value: CoachingExplanationOutcome;
  expiresAt: Date;
}

export class InMemoryExplanationCache implements ExplanationCache {
  readonly entries = new Map<string, CacheEntry>();

  async get(cacheKey: string, now: Date) {
    const entry = this.entries.get(cacheKey);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.entries.delete(cacheKey);
      return null;
    }
    return structuredClone(entry.value);
  }

  async set(
    cacheKey: string,
    value: CoachingExplanationOutcome,
    expiresAt: Date,
  ) {
    this.entries.set(cacheKey, {
      value: structuredClone(value),
      expiresAt: new Date(expiresAt),
    });
  }
}

export interface InMemoryBudgetLimits {
  maxCostPerRequestMicros: number;
  maxSubjectDailyCostMicros: number;
  maxGlobalMonthlyCostMicros: number;
}

interface Reservation {
  subjectHash: string;
  dayKey: string;
  monthKey: string;
  reservedCostMicros: number;
}

function add(map: Map<string, number>, key: string, delta: number) {
  const next = (map.get(key) ?? 0) + delta;
  if (next === 0) map.delete(key);
  else map.set(key, next);
}

export class InMemoryExplanationBudgetLedger implements ExplanationBudgetLedger {
  private readonly subjectDaily = new Map<string, number>();
  private readonly globalMonthly = new Map<string, number>();
  private readonly reservations = new Map<string, Reservation>();

  constructor(private readonly limits: InMemoryBudgetLimits) {}

  async authorize(input: {
    subjectHash: string;
    requestHash: string;
    reservedCostMicros: number;
    now: Date;
  }): Promise<BudgetAuthorization> {
    if (!/^[a-f0-9]{64}$/.test(input.subjectHash)) {
      throw new TypeError("subjectHash must be a lowercase SHA-256 digest");
    }
    if (!/^[a-f0-9]{64}$/.test(input.requestHash)) {
      throw new TypeError("requestHash must be a lowercase SHA-256 digest");
    }
    if (
      !Number.isInteger(input.reservedCostMicros) ||
      input.reservedCostMicros < 0 ||
      input.reservedCostMicros > this.limits.maxCostPerRequestMicros
    ) {
      return { allowed: false, reason: "request_limit" };
    }
    const dayKey = `${input.subjectHash}:${input.now.toISOString().slice(0, 10)}`;
    const monthKey = input.now.toISOString().slice(0, 7);
    if (
      (this.subjectDaily.get(dayKey) ?? 0) + input.reservedCostMicros >
      this.limits.maxSubjectDailyCostMicros
    ) {
      return { allowed: false, reason: "subject_daily_limit" };
    }
    if (
      (this.globalMonthly.get(monthKey) ?? 0) + input.reservedCostMicros >
      this.limits.maxGlobalMonthlyCostMicros
    ) {
      return { allowed: false, reason: "global_monthly_limit" };
    }
    const reservationId = createHash("sha256")
      .update(`${input.requestHash}:${randomUUID()}`)
      .digest("hex");
    add(this.subjectDaily, dayKey, input.reservedCostMicros);
    add(this.globalMonthly, monthKey, input.reservedCostMicros);
    this.reservations.set(reservationId, {
      subjectHash: input.subjectHash,
      dayKey,
      monthKey,
      reservedCostMicros: input.reservedCostMicros,
    });
    return { allowed: true, reservationId };
  }

  async settle(reservationId: string, actualCostMicros: number) {
    const reservation = this.reservations.get(reservationId);
    if (!reservation) throw new Error("Unknown AI budget reservation.");
    if (!Number.isInteger(actualCostMicros) || actualCostMicros < 0) {
      throw new TypeError("actualCostMicros must be a non-negative integer");
    }
    const delta = actualCostMicros - reservation.reservedCostMicros;
    add(this.subjectDaily, reservation.dayKey, delta);
    add(this.globalMonthly, reservation.monthKey, delta);
    this.reservations.delete(reservationId);
  }

  async release(reservationId: string) {
    const reservation = this.reservations.get(reservationId);
    if (!reservation) return;
    add(this.subjectDaily, reservation.dayKey, -reservation.reservedCostMicros);
    add(
      this.globalMonthly,
      reservation.monthKey,
      -reservation.reservedCostMicros,
    );
    this.reservations.delete(reservationId);
  }
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function stableJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }
  if (typeof value === "object" && value !== null) {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
