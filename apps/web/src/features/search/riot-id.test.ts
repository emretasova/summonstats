import { describe, expect, it } from "vitest";

import { parseRiotId } from "./riot-id";

describe("parseRiotId", () => {
  it("accepts normalized Unicode names and the last hash separator", () => {
    expect(parseRiotId("  Çağrı#TR1 ")).toEqual({
      gameName: "Çağrı",
      tagLine: "TR1",
    });
  });

  it("rejects missing, short, whitespace and control-character tags", () => {
    expect(parseRiotId("invalid")).toBeNull();
    expect(parseRiotId("Name#A")).toBeNull();
    expect(parseRiotId("Name#TR 1")).toBeNull();
    expect(parseRiotId("Name#TR\n1")).toBeNull();
  });
});
