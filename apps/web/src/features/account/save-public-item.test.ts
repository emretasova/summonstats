import { describe, expect, it } from "vitest";

import { roleForSavedMatchup } from "./save-public-item";

describe("public save action", () => {
  it("maps presentation roles only to the contracted saved-matchup enum", () => {
    expect(roleForSavedMatchup("middle")).toBe("MIDDLE");
    expect(roleForSavedMatchup("support")).toBe("UTILITY");
    expect(roleForSavedMatchup("unknown")).toBeNull();
  });
});
