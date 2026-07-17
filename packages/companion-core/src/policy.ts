import {
  companionManualConditions,
  type CompanionManualCondition,
  type CompanionRelayDelta,
  type CompanionSnapshot,
} from "./types";

const prohibitedConcept =
  /enemy|opponent|jungler|fog|unseen|hidden|cooldown|respawn|recall.?timer|location|position.?track|target/i;

const manualConditionSet = new Set<string>(companionManualConditions);

export function parseManualConditions(
  values: readonly string[],
): CompanionManualCondition[] {
  if (values.length > 8) {
    throw new Error("manual_condition_limit_exceeded");
  }

  const unique = new Set<CompanionManualCondition>();
  for (const value of values) {
    if (!manualConditionSet.has(value) || prohibitedConcept.test(value)) {
      throw new Error("manual_condition_not_allowed");
    }
    unique.add(value as CompanionManualCondition);
  }
  return [...unique];
}

function assertPolicyValue(value: unknown, path: string): void {
  if (prohibitedConcept.test(path)) {
    throw new Error("prohibited_companion_concept");
  }
  if (typeof value === "string" && prohibitedConcept.test(value)) {
    throw new Error("prohibited_companion_concept");
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      assertPolicyValue(item, `${path}.${String(index)}`);
    });
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      assertPolicyValue(child, `${path}.${key}`);
    }
  }
}

export function assertCompanionPolicy(
  value: CompanionSnapshot | CompanionRelayDelta,
): void {
  assertPolicyValue(value, "companion");
}

export function isProhibitedCompanionText(value: string): boolean {
  return prohibitedConcept.test(value);
}
