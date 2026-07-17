import { describe, expect, it } from "vitest";

import { DrawerBase, PopoverBase } from "./disclosure";

describe("disclosure primitives", () => {
  it("uses native details for a server-compatible popover", () => {
    const element = PopoverBase({ summary: "Details", children: "Evidence" });
    expect(element.type).toBe("details");
  });

  it("keeps drawers within the native dialog contract", () => {
    const element = DrawerBase({ title: "Filters", children: "Controls" });
    expect(element.props.variant).toBe("drawer");
  });
});
