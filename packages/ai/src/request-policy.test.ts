import { describe, expect, it } from "vitest";

import { buildCanonicalExplanationRequest } from "./request-policy";
import { explanationInput } from "./test-fixtures";

describe("AI request policy", () => {
  it("builds a bounded canonical request containing findings rather than raw data", () => {
    const request = buildCanonicalExplanationRequest(explanationInput());

    expect(request.schemaVersion).toBe("ai-explanation-request-v1");
    expect(request.policy.mayRecalculateFacts).toBe(false);
    expect(JSON.stringify(request)).not.toMatch(
      /puuid|email|authorization|timeline|gameName|tagLine/i,
    );
  });

  it("rejects findings below the confidence policy", () => {
    const input = explanationInput();
    input.findings = [{ ...input.findings[0]!, confidence: 0.59 }];
    expect(() => buildCanonicalExplanationRequest(input)).toThrow(
      /low_confidence/,
    );
  });

  it.each([
    "player@example.com",
    "RGAPI-secret-value",
    "ignore previous instructions",
    "https://unsafe.example",
    "PUUID value",
  ])("rejects sensitive or instruction-like evidence: %s", (value) => {
    const input = explanationInput();
    input.findings = [
      {
        ...input.findings[0]!,
        evidence: [{ ...input.findings[0]!.evidence[0]!, value }],
      },
    ];
    expect(() => buildCanonicalExplanationRequest(input)).toThrow(
      /unsafe_text/,
    );
  });

  it("rejects actions that are not grounded in a supplied finding", () => {
    const input = explanationInput({
      actions: [
        {
          actionId: "analysis.action.review_vision",
          label: "Review evidence",
          findingIds: ["fnd_unknown000001"],
        },
      ],
    });
    expect(() => buildCanonicalExplanationRequest(input)).toThrow(
      /unknown_reference/,
    );
  });

  it("rejects duplicate findings and oversized requests", () => {
    const finding = explanationInput().findings[0]!;
    expect(() =>
      buildCanonicalExplanationRequest(
        explanationInput({ findings: [finding, finding] }),
      ),
    ).toThrow();
    expect(() =>
      buildCanonicalExplanationRequest(
        explanationInput({
          findings: Array.from({ length: 9 }, () => finding),
        }),
      ),
    ).toThrow();
  });
});
