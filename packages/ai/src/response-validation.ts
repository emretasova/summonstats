import type {
  CanonicalExplanationRequest,
  ProviderExplanationBlock,
  ProviderExplanationResponse,
} from "./types";

const forbiddenClaimPattern =
  /(?:\bmmr\b|\belo\b|hidden rating|server strength|enemy cooldown|unseen enem|fog of war|personality profile|psychological profile|gizli mmr|sunucu g[üu]c[üu]|rakip bekleme s[üu]resi|g[öo]r[üu]nmeyen rakip|ki[sş]ilik profili)/i;
const urlPattern = /(?:https?:\/\/|www\.)/i;
const numericTokenPattern = /[-+]?\d+(?:[.,]\d+)?%?/g;

export class AiResponseValidationError extends Error {
  constructor(
    readonly code:
      | "invalid_shape"
      | "unknown_reference"
      | "unsupported_number"
      | "forbidden_claim"
      | "wrong_locale",
  ) {
    super(`AI explanation response rejected: ${code}`);
    this.name = "AiResponseValidationError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = [],
) {
  const allowed = new Set([...required, ...optional]);
  return (
    required.every((key) => Object.hasOwn(value, key)) &&
    Object.keys(value).every((key) => allowed.has(key))
  );
}

function safeProse(value: unknown, maximumLength: number): value is string {
  return (
    typeof value === "string" &&
    value.trim() === value &&
    value.length >= 1 &&
    value.length <= maximumLength &&
    !/[\u0000-\u001f\u007f]/.test(value) &&
    !urlPattern.test(value)
  );
}

function numericClaims(value: string): string[] {
  return value.match(numericTokenPattern) ?? [];
}

function numericValue(token: string): number | null {
  const parsed = Number(token.replace("%", "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function assertNoForbiddenClaim(value: string) {
  if (forbiddenClaimPattern.test(value)) {
    throw new AiResponseValidationError("forbidden_claim");
  }
}

function parseBlock(value: unknown): ProviderExplanationBlock {
  if (
    !isRecord(value) ||
    !hasExactKeys(
      value,
      ["findingId", "title", "explanation", "evidenceFactIds", "uncertainty"],
      ["actionId"],
    ) ||
    typeof value.findingId !== "string" ||
    !safeProse(value.title, 120) ||
    !safeProse(value.explanation, 800) ||
    !safeProse(value.uncertainty, 240) ||
    !Array.isArray(value.evidenceFactIds) ||
    value.evidenceFactIds.length < 1 ||
    value.evidenceFactIds.length > 8 ||
    value.evidenceFactIds.some((factId) => typeof factId !== "string") ||
    (value.actionId !== undefined && typeof value.actionId !== "string")
  ) {
    throw new AiResponseValidationError("invalid_shape");
  }
  return {
    findingId: value.findingId,
    title: value.title,
    explanation: value.explanation,
    evidenceFactIds: value.evidenceFactIds as string[],
    uncertainty: value.uncertainty,
    ...(typeof value.actionId === "string" ? { actionId: value.actionId } : {}),
  };
}

export function validateProviderExplanationResponse(
  request: CanonicalExplanationRequest,
  value: unknown,
): ProviderExplanationResponse {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["locale", "summary", "blocks", "limitations"]) ||
    (value.locale !== "en" && value.locale !== "tr") ||
    !safeProse(value.summary, 480) ||
    !Array.isArray(value.blocks) ||
    value.blocks.length !== request.findings.length ||
    !Array.isArray(value.limitations) ||
    value.limitations.length < 1 ||
    value.limitations.length > 8 ||
    value.limitations.some((item) => !safeProse(item, 240))
  ) {
    throw new AiResponseValidationError("invalid_shape");
  }
  if (value.locale !== request.locale) {
    throw new AiResponseValidationError("wrong_locale");
  }
  assertNoForbiddenClaim(value.summary);
  if (numericClaims(value.summary).length > 0) {
    throw new AiResponseValidationError("unsupported_number");
  }
  for (const limitation of value.limitations as string[]) {
    assertNoForbiddenClaim(limitation);
    if (numericClaims(limitation).length > 0) {
      throw new AiResponseValidationError("unsupported_number");
    }
  }

  const blocks = value.blocks.map(parseBlock);
  const seenFindings = new Set<string>();
  for (const block of blocks) {
    const finding = request.findings.find(
      (candidate) => candidate.findingId === block.findingId,
    );
    if (!finding || seenFindings.has(block.findingId)) {
      throw new AiResponseValidationError("unknown_reference");
    }
    seenFindings.add(block.findingId);
    const evidence = block.evidenceFactIds.map((factId) => {
      const fact = finding.evidence.find(
        (candidate) => candidate.factId === factId,
      );
      if (!fact) throw new AiResponseValidationError("unknown_reference");
      return fact;
    });
    if (new Set(block.evidenceFactIds).size !== block.evidenceFactIds.length) {
      throw new AiResponseValidationError("invalid_shape");
    }
    if (block.actionId) {
      const action = request.actions.find(
        (candidate) => candidate.actionId === block.actionId,
      );
      if (!action?.findingIds.includes(block.findingId)) {
        throw new AiResponseValidationError("unknown_reference");
      }
    }
    const prose = `${block.title} ${block.explanation} ${block.uncertainty}`;
    assertNoForbiddenClaim(prose);
    const allowedNumbers = evidence
      .filter((fact) => typeof fact.value === "number")
      .map((fact) => fact.value as number);
    for (const token of numericClaims(prose)) {
      const claim = numericValue(token);
      if (
        claim === null ||
        !allowedNumbers.some((allowed) => Math.abs(allowed - claim) < 0.000_001)
      ) {
        throw new AiResponseValidationError("unsupported_number");
      }
    }
  }
  if (seenFindings.size !== request.findings.length) {
    throw new AiResponseValidationError("unknown_reference");
  }
  return {
    locale: request.locale,
    summary: value.summary,
    blocks,
    limitations: [...(value.limitations as string[])],
  };
}
