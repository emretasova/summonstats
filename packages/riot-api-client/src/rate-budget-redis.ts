import type {
  RiotAtomicBudgetStore,
  RiotBudgetDecision,
} from "./rate-budget.js";

export const RIOT_BUDGET_CONSUME_LUA = `
local paused_until = tonumber(redis.call('HGET', KEYS[1], 'paused_until') or '0')
local now = tonumber(ARGV[1])
if paused_until > now then
  return {0, paused_until - now, 0}
end
local count = tonumber(redis.call('HGET', KEYS[1], 'count') or '0')
local reset_at = tonumber(redis.call('HGET', KEYS[1], 'reset_at') or '0')
local window = tonumber(ARGV[3])
if reset_at <= now then
  count = 0
  reset_at = now + window
end
local limit = tonumber(ARGV[2])
if count >= limit then
  return {0, math.max(0, reset_at - now), 0}
end
count = count + 1
redis.call('HSET', KEYS[1], 'count', count, 'reset_at', reset_at)
redis.call('PEXPIREAT', KEYS[1], math.max(reset_at, paused_until))
return {1, 0, limit - count}
`;

export const RIOT_BUDGET_PAUSE_LUA = `
local existing = tonumber(redis.call('HGET', KEYS[1], 'paused_until') or '0')
local requested = tonumber(ARGV[1])
local now = tonumber(ARGV[2])
local until_at = math.max(existing, requested)
redis.call('HSET', KEYS[1], 'paused_until', until_at)
redis.call('PEXPIREAT', KEYS[1], until_at)
return math.max(0, until_at - now)
`;

export interface RedisEvalPort {
  eval(
    script: string,
    numberOfKeys: number,
    ...args: Array<string | number>
  ): Promise<unknown>;
}

function parseDecision(value: unknown): RiotBudgetDecision {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    !value.every((item) => typeof item === "number")
  ) {
    throw new Error("Redis returned an invalid Riot budget decision.");
  }
  const allowed = value[0]!;
  const retryAfterMs = value[1]!;
  const remaining = value[2]!;
  if (
    (allowed !== 0 && allowed !== 1) ||
    !Number.isInteger(retryAfterMs) ||
    retryAfterMs < 0 ||
    !Number.isInteger(remaining) ||
    remaining < 0
  ) {
    throw new Error("Redis returned an invalid Riot budget tuple.");
  }
  return { allowed: allowed === 1, retryAfterMs, remaining };
}

export function createRedisRiotBudgetStore(
  redis: RedisEvalPort,
): RiotAtomicBudgetStore {
  return {
    async consume(input) {
      const value = await redis.eval(
        RIOT_BUDGET_CONSUME_LUA,
        1,
        input.key,
        input.nowMs,
        input.limit,
        input.windowMs,
      );
      return parseDecision(value);
    },
    async pause(input) {
      const value = await redis.eval(
        RIOT_BUDGET_PAUSE_LUA,
        1,
        input.key,
        input.untilMs,
        input.nowMs,
      );
      if (!Number.isInteger(value) || (value as number) < 0) {
        throw new Error("Redis returned an invalid Riot pause result.");
      }
    },
  };
}
