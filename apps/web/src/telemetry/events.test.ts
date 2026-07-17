import { describe, expect, it, vi } from "vitest";

import { createTelemetry, noopTelemetry, type TelemetryEvent } from "./events";

describe("frontend telemetry contract", () => {
  it("is provider-independent and no-op by default", () => {
    expect(createTelemetry()).toBe(noopTelemetry);
    expect(() =>
      createTelemetry().capture({
        name: "public_search_submitted",
        properties: { platform: "TR1", dataMode: "demo" },
      }),
    ).not.toThrow();
  });

  it("carries interaction context without Riot IDs or private identifiers", () => {
    const capture = vi.fn();
    const event: TelemetryEvent = {
      name: "analytics_surface_viewed",
      properties: { surface: "player", locale: "tr", dataMode: "demo" },
    };

    createTelemetry({ capture }).capture(event);

    const serialized = JSON.stringify(capture.mock.calls[0]);
    expect(serialized).not.toMatch(
      /puuid|playerId|riotId|gameName|tagLine|email|identifier/i,
    );
  });
});
