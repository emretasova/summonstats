import { describe, expect, it } from "vitest";

import { getDocumentAttributes } from "./document";

describe("localized root document", () => {
  it("renders Turkish as the SSR document language", () => {
    const attributes = getDocumentAttributes("tr", "demo");
    expect(attributes.lang).toBe("tr");
    expect(attributes["data-design"]).toBe("immersive-esports-v1");
  });
});
