import { describe, expect, it, vi } from "vitest";

import {
  decodeRawRiotSourceForTest,
  prepareRawRiotSource,
  RAW_RIOT_RETENTION_DAYS,
  storeRawRiotSource,
} from "./raw-source.js";

describe("raw Riot source envelope", () => {
  it("creates a deterministic gzip envelope with a 30-day expiry", async () => {
    const capturedAt = new Date("2026-07-16T00:00:00.000Z");
    const prepared = prepareRawRiotSource({
      endpointFamily: "match-v5",
      route: "europe",
      sourceRef: "EUW1_123",
      payload: { metadata: { matchId: "EUW1_123" }, value: "x".repeat(500) },
      capturedAt,
    });
    expect(prepared.expiresAt.getTime() - capturedAt.getTime()).toBe(
      RAW_RIOT_RETENTION_DAYS * 86_400_000,
    );
    expect(prepared.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(prepared.compressedBytes).toBeLessThan(prepared.uncompressedBytes);
    expect(decodeRawRiotSourceForTest(prepared.compressedBody)).toEqual({
      metadata: { matchId: "EUW1_123" },
      value: "x".repeat(500),
    });

    const store = { put: vi.fn(() => Promise.resolve()) };
    await storeRawRiotSource(store, prepared);
    expect(store.put).toHaveBeenCalledWith(
      expect.objectContaining({
        key: prepared.objectKey,
        contentType: "application/json",
        contentEncoding: "gzip",
        expiresAt: prepared.expiresAt,
      }),
    );
  });

  it("rejects oversized or invalid source metadata", () => {
    expect(() =>
      prepareRawRiotSource({
        endpointFamily: "MATCH V5",
        route: "europe",
        sourceRef: "id",
        payload: {},
        capturedAt: new Date(),
      }),
    ).toThrow(/metadata/);
  });
});
