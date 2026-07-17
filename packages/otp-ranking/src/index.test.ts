import { describe, expect, it } from "vitest";

import {
  activityComponent,
  calculateSpecialistScore,
  depthComponent,
} from "./index";

describe("Specialist Score v1", () => {
  it("weights specialization components and excludes rank", () => {
    expect(
      calculateSpecialistScore({
        playRate: 0.82,
        adjustedWinRatePercentile: 0.74,
        depth: 0.95,
        roleConsistency: 0.91,
        activity: 0.8,
      }),
    ).toBe(83.3);
  });

  it("clamps all component values", () => {
    expect(
      calculateSpecialistScore({
        playRate: 4,
        adjustedWinRatePercentile: -2,
        depth: 2,
        roleConsistency: 2,
        activity: 2,
      }),
    ).toBe(75);
  });

  it("uses saturating depth and decaying activity", () => {
    expect(depthComponent(100)).toBe(1);
    expect(depthComponent(25)).toBe(0.5);
    expect(activityComponent(20, 14)).toBeCloseTo(0.5);
  });
});
