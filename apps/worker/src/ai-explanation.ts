import type { CoachingExplanationOutcome, ExplainInput } from "@summonstats/ai";
import type {
  AiExplanationRepository,
  ClaimedAiExplanation,
} from "@summonstats/database";

export interface AiExplanationJobInput {
  explanationId: string;
}

export type AiExplanationJobResult =
  | { state: "skipped" }
  | {
      state: "completed";
      mode: "provider" | "fallback";
      delivery: "generated" | "cache";
    }
  | { state: "retry_queued" }
  | { state: "failed" };

export interface AiExplanationWorkerRepository {
  claimExplanation(
    explanationId: string,
    now?: Date,
    leaseDurationMs?: number,
  ): Promise<ClaimedAiExplanation | null>;
  completeExplanation(
    explanationId: string,
    leaseToken: string,
    outcome: CoachingExplanationOutcome,
    now?: Date,
  ): ReturnType<AiExplanationRepository["completeExplanation"]>;
  failExplanation(
    explanationId: string,
    leaseToken: string,
    safeErrorCode: string,
    now?: Date,
    retryDelayMs?: number,
  ): ReturnType<AiExplanationRepository["failExplanation"]>;
}

export function createAiExplanationProcessor(
  repository: AiExplanationWorkerRepository,
  explain: (input: ExplainInput) => Promise<CoachingExplanationOutcome>,
  options: {
    now?: () => Date;
    leaseDurationMs?: number;
    retryDelayMs?: number;
  } = {},
) {
  const now = options.now ?? (() => new Date());
  const leaseDurationMs = options.leaseDurationMs ?? 60_000;
  const retryDelayMs = options.retryDelayMs ?? 30_000;
  return async function processAiExplanation(
    input: AiExplanationJobInput,
  ): Promise<AiExplanationJobResult> {
    if (!/^aix_[A-Za-z0-9_-]{8,64}$/.test(input.explanationId)) {
      throw new TypeError("explanationId must be opaque");
    }
    const claimed = await repository.claimExplanation(
      input.explanationId,
      now(),
      leaseDurationMs,
    );
    if (!claimed) return { state: "skipped" };
    try {
      const outcome = await explain({
        subjectHash: claimed.subjectHash,
        request: claimed.request,
      });
      await repository.completeExplanation(
        claimed.explanationId,
        claimed.leaseToken,
        outcome,
        now(),
      );
      return {
        state: "completed",
        mode: outcome.mode,
        delivery: outcome.delivery,
      };
    } catch {
      const state = await repository.failExplanation(
        claimed.explanationId,
        claimed.leaseToken,
        "generation_failed",
        now(),
        retryDelayMs,
      );
      return { state: state === "queued" ? "retry_queued" : "failed" };
    }
  };
}
