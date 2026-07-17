import { describe, expect, it } from "vitest";

import { endpointForAccountScope, safeAccountError } from "./account-surface";

describe("account route scopes", () => {
  it("loads only the collection required by a child route", () => {
    expect(endpointForAccountScope("overview")).toBeNull();
    expect(endpointForAccountScope("saved-players")).toBe(
      "/api/account/saved-players",
    );
    expect(endpointForAccountScope("devices")).toBe("/api/account/devices");
  });

  it("keeps authentication and throttling states distinct", () => {
    expect(safeAccountError(401)).toBe("signed_out");
    expect(safeAccountError(429)).toBe("rate_limited");
    expect(safeAccountError(503)).toBe("unavailable");
    expect(safeAccountError(502)).toBe("error");
  });
});
