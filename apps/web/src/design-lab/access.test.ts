import { describe, expect, it } from "vitest";

import { isDesignLabAvailable } from "./access";

describe("Design Lab access", () => {
  it("is development-only", () => {
    expect(isDesignLabAvailable("development")).toBe(true);
    expect(isDesignLabAvailable("test")).toBe(true);
    expect(isDesignLabAvailable("production")).toBe(false);
  });
});
