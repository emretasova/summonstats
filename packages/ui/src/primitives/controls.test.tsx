import { describe, expect, it } from "vitest";

import {
  ButtonBase,
  CheckboxBase,
  IconButton,
  SearchInput,
  SwitchBase,
} from "./controls";

describe("control primitives", () => {
  it("fails closed while a button is busy", () => {
    const element = ButtonBase({ children: "Save", busy: true });
    expect(element.props.disabled).toBe(true);
    expect(element.props["aria-busy"]).toBe(true);
  });

  it("uses the native checkbox switch contract", () => {
    const element = SwitchBase({ label: "Analytics" });
    const input = element.props.children[0];
    expect(input.props.type).toBe("checkbox");
    expect(input.props.role).toBe("switch");
  });

  it("requires an accessible label for icon-only actions", () => {
    const element = IconButton({ label: "Open menu", children: "☰" });
    expect(element.props["aria-label"]).toBe("Open menu");
  });

  it("keeps search and checkbox semantics native", () => {
    expect(SearchInput({ name: "riotId" }).props.type).toBe("search");
    expect(CheckboxBase({ label: "Consent" }).props.type).toBe("checkbox");
  });
});
