import { describe, expect, it } from "vitest";

import { validateProviderExplanationResponse } from "./response-validation";
import {
  canonicalExplanationRequest,
  validProviderOutput,
} from "./test-fixtures";

describe("AI response validation", () => {
  it("accepts fully grounded English and Turkish outputs", () => {
    expect(
      validateProviderExplanationResponse(
        canonicalExplanationRequest(),
        validProviderOutput("en"),
      ),
    ).toEqual(validProviderOutput("en"));
    expect(
      validateProviderExplanationResponse(
        canonicalExplanationRequest({ locale: "tr" }),
        validProviderOutput("tr"),
      ).locale,
    ).toBe("tr");
  });

  it("rejects unsupported numbers even when a block cites evidence", () => {
    const output = validProviderOutput("en");
    output.blocks[0]!.explanation = "The recorded rate is 99 percent.";
    expect(() =>
      validateProviderExplanationResponse(
        canonicalExplanationRequest(),
        output,
      ),
    ).toThrow(/unsupported_number/);
  });

  it("rejects unknown finding, fact, and action references", () => {
    for (const patch of [
      { findingId: "fnd_unknown000001" },
      { evidenceFactIds: ["unknown-fact"] },
      { actionId: "analysis.action.invented" },
    ]) {
      const output = validProviderOutput("en");
      Object.assign(output.blocks[0]!, patch);
      expect(() =>
        validateProviderExplanationResponse(
          canonicalExplanationRequest(),
          output,
        ),
      ).toThrow(/unknown_reference/);
    }
  });

  it.each([
    "Your hidden MMR is weak.",
    "Track the enemy cooldown.",
    "This proves a personality profile.",
  ])("rejects prohibited product claims: %s", (claim) => {
    const output = validProviderOutput("en");
    output.blocks[0]!.explanation = claim;
    expect(() =>
      validateProviderExplanationResponse(
        canonicalExplanationRequest(),
        output,
      ),
    ).toThrow(/forbidden_claim/);
  });

  it("rejects wrong locale, unknown fields, and unreferenced summary numbers", () => {
    expect(() =>
      validateProviderExplanationResponse(canonicalExplanationRequest(), {
        ...validProviderOutput("tr"),
      }),
    ).toThrow(/wrong_locale/);
    expect(() =>
      validateProviderExplanationResponse(canonicalExplanationRequest(), {
        ...validProviderOutput("en"),
        internalReasoning: "hidden",
      }),
    ).toThrow(/invalid_shape/);
    expect(() =>
      validateProviderExplanationResponse(canonicalExplanationRequest(), {
        ...validProviderOutput("en"),
        summary: "There are 75 reasons to act.",
      }),
    ).toThrow(/unsupported_number/);
  });
});
