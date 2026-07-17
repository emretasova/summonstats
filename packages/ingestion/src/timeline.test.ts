import { describe, expect, it } from "vitest";

import { normalizeMatchTimeline } from "./timeline.js";

describe("match timeline normalization", () => {
  it("allowlists post-game events and derives ordered purchase paths", () => {
    const result = normalizeMatchTimeline({
      expectedMatchId: "TR1_TEST_1",
      payload: {
        metadata: { matchId: "TR1_TEST_1" },
        info: {
          frameInterval: 60_000,
          frames: [
            {
              events: [
                {
                  type: "ITEM_PURCHASED",
                  timestamp: 70_000,
                  participantId: 1,
                  itemId: 1001,
                },
                {
                  type: "SKILL_LEVEL_UP",
                  timestamp: 80_000,
                  participantId: 1,
                  skillSlot: 1,
                },
                {
                  type: "CHAMPION_KILL",
                  timestamp: 90_000,
                  killerId: 1,
                  victimId: 6,
                  assistingParticipantIds: [2],
                },
              ],
            },
            {
              events: [
                {
                  type: "ITEM_PURCHASED",
                  timestamp: 130_000,
                  participantId: 1,
                  itemId: 2003,
                },
              ],
            },
          ],
        },
      },
    });
    expect(result.events.map((event) => event.type)).toEqual([
      "ITEM_PURCHASED",
      "CHAMPION_KILL",
      "ITEM_PURCHASED",
    ]);
    expect(result.itemPaths).toEqual([
      {
        participantId: 1,
        purchases: [
          { timestampMs: 70_000, itemId: 1001 },
          { timestampMs: 130_000, itemId: 2003 },
        ],
      },
    ]);
  });

  it("rejects mismatched timeline identity", () => {
    expect(() =>
      normalizeMatchTimeline({
        expectedMatchId: "NA1_OTHER",
        payload: {
          metadata: { matchId: "NA1_TEST" },
          info: { frameInterval: 60_000, frames: [] },
        },
      }),
    ).toThrow(/does not match/);
  });
});
