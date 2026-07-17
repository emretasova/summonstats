import { describe, expect, it } from "vitest";

import { parseFocusedPlayerId, selectFocusedParticipant } from "./match-focus";

describe("match focus mapping", () => {
  const participants = [
    { playerId: "ply_blue", result: "loss" },
    { playerId: "ply_owner", result: "loss" },
    { playerId: "ply_winner", result: "win" },
  ] as const;

  it("selects the explicitly linked opaque player even when they lost", () => {
    expect(selectFocusedParticipant(participants, "ply_owner")).toBe(
      participants[1],
    );
  });

  it("falls back to the first normalized participant without a valid context", () => {
    expect(selectFocusedParticipant(participants, "ply_missing")).toBe(
      participants[0],
    );
  });

  it("accepts only opaque SummonStats player identifiers", () => {
    expect(parseFocusedPlayerId("ply_405c10e5ecf544c5bf2325763b84e076")).toBe(
      "ply_405c10e5ecf544c5bf2325763b84e076",
    );
    expect(parseFocusedPlayerId("EUW1_123456789")).toBeUndefined();
    expect(parseFocusedPlayerId(["ply_owner"])).toBeUndefined();
  });
});
