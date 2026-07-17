import { describe, expect, it } from "vitest";

import { getSurfaceStateTone, type SurfaceStateKind } from "./surface-state";

describe("surface state mapping", () => {
  it("maps every state to a stable semantic tone", () => {
    const kinds: SurfaceStateKind[] = [
      "ready",
      "loading",
      "queued",
      "running",
      "empty",
      "insufficient_sample",
      "invalid_input",
      "not_found",
      "rate_limited",
      "upstream_unavailable",
      "deleted_or_suppressed",
      "policy_disabled",
      "capability_gated",
      "unauthorized",
      "signed_out",
      "error",
    ];
    expect(kinds.map(getSurfaceStateTone)).toHaveLength(kinds.length);
    expect(getSurfaceStateTone("rate_limited")).toBe("warning");
    expect(getSurfaceStateTone("error")).toBe("danger");
  });
});
