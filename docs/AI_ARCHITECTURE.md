# AI Architecture

Status: Local provider-independent implementation complete; external activation gated

Last updated: 2026-07-16

## Purpose

AI turns validated structured findings into clear English or Turkish coaching explanations. It does not calculate match facts, statistics, Specialist Score, Performance Score, timestamps, purchases, objectives, cooldowns, matchup claims, or confidence.

## Data flow

```text
versioned structured findings + approved user preferences
  -> redaction and confidence policy
  -> canonical AI request schema
  -> prompt template/version
  -> provider adapter
  -> strict structured response
  -> schema/evidence/citation validation
  -> safety and cost checks
  -> cached explanation or deterministic fallback
```

Raw Riot payloads, unbounded timelines, hidden identifiers, and API credentials never enter prompts.

## Implemented boundary

- `@summonstats/ai` defines immutable request/response/prompt/fallback/evaluation versions and strict canonical TypeScript contracts.
- Server request policy accepts one to eight confidence-qualified findings, bounded evidence, limitations, and approved action references. It rejects unknown identity/user fields, PUUID/Riot ID markers, credentials, URLs, prompt-injection text, unsafe controls, and unbounded content.
- Response validation requires exact fields, locale, finding/fact/action references, uncertainty and limitations; rejects unsupported numbers, URLs, hidden MMR/Elo/server-strength claims, enemy cooldown/unseen-position content, personality profiling, and oversized output.
- The engine hashes canonical input and provider policy, collapses duplicate work, applies request/subject-day/global-month budgets, enforces timeout/output/cost limits, and uses localized deterministic fallback for every unavailable, invalid, unsafe, over-budget, or failed result.
- The generic provider adapter permits only one configured HTTPS endpoint, disables redirects, bounds content type/body size, validates the response envelope and usage, and keeps credentials server-only.
- Migration `0009` stores private versioned requests/results and hashed expiring leases. The repository and worker recheck active RSO-backed ownership, source finding confidence/hash, deduplication, retry, and fencing before publication.
- `POST /v1/account/analysis/explanations`, generated SDK types, the exact account BFF mutation, and the English/Turkish evidence-primary panel expose only opaque identifiers and structured state. Client prompt, model, cost, ownership, and output fields are not accepted.
- `account-export-v3` includes the owner's structured explanations; account/Riot purge cancels queued work, clears leases, and removes the rows.
- `AI_EXPLANATION_MODE` defaults to `disabled`. Enabled deterministic/HTTP modes require explicit locale and percentage rollout, provider policy, and injected durable cache/budget adapters; HTTP additionally requires an exact endpoint allowlist and recorded privacy/data-control review.

## Provider abstraction

`CoachingExplanationProvider` accepts a canonical request and returns a canonical response regardless of vendor. Adapters own authentication, timeouts, retryability, model identifiers, token/cost accounting, and provider-specific structured-output configuration. Product code does not import a vendor SDK outside adapters.

The canonical request contains:

- Locale, allowed tone/detail, and accessibility reading level.
- Structured findings with stable IDs, evidence labels, confidence, limitations, and approved action keys.
- Repeated-pattern summaries already calculated deterministically.
- A bounded glossary of game terms and translation constraints.
- Explicit prohibited claims and output length/cost budget.

The canonical response contains:

- Summary and ordered explanation blocks.
- Referenced finding IDs for every factual sentence.
- Suggested actions selected only from supplied action IDs or schema-constrained variants.
- Stated uncertainty/limitations.
- Locale and prompt/model/provider versions.

## Validation and safeguards

- Reject unknown fields, unmatched finding references, unsupported numbers/timestamps/items, missing limitations, or action IDs not in the request.
- Extract every numeric/token-like claim and require an exact evidence reference.
- Do not invoke AI when finding confidence is below policy threshold or when evidence completeness fails.
- Render the deterministic localized template on timeout, invalid response, cost denial, unavailable provider, or validation failure.
- Never retry a structurally unsafe response with a looser schema.
- Version prompts immutably; evaluate a change on a golden multilingual suite before rollout.
- Feature flags control provider, model, locale, percentage rollout, and complete kill switch.

## Privacy and retention

- Remove PUUID, email, exact Riot ID where unnecessary, device/session identifiers, tokens, and raw payloads.
- Use providers/configurations that permit no-training/no-retention controls where contractually available.
- Default transient trace retention is at most 30 days with redaction; disable provider logging where possible.
- A user-saved explanation follows the report's retention and is deletable/exportable.
- Do not use public-player AI personality/psychology profiling.

## Cost and reliability

- Per-user/day, per-report, and global monthly token/currency budgets.
- Cache key includes structured input hash, locale, prompt version, model policy, and output schema version.
- Collapse duplicate in-flight requests and never regenerate unchanged saved explanations automatically.
- Timeouts and capped transient retries; circuit break unhealthy providers.
- Record latency, cost, validity, fallback rate, and user feedback without logging raw sensitive prompts.

## Observability and evaluation

- Golden cases cover reliable, partial, conflicting, low-confidence, multilingual, and prohibited-content inputs.
- Assertions: no unsupported numbers, complete finding references, correct language, preserved uncertainty, action grounding, and maximum length.
- Human review rubric: factual faithfulness, usefulness, calibration, tone, translation, and non-dictation.
- Red-team prompts for hidden MMR, enemy tracking, invented events, identity inference, and score recalculation must be refused or excluded by schema.
- Compare providers on validation pass rate and grounded usefulness, not prose style alone.

## Rollout gate

AI remains absent from the public MVP and external provider generation remains disabled. It may launch only after deterministic analysis is stable, approved ownership and normalized findings exist, privacy/legal/provider data controls are reviewed, durable budgets/cache and credentials exist, real-provider English/Turkish evaluation passes, fallback is proven, the product feature inventory is audited, and the UI keeps evidence primary. Riot permits approved training tools to show a player's own match history and aggregate statistics but prohibits unfair advantage, hidden/unseen information, enemy cooldown tracking, alternative MMR/Elo systems, and tools that dictate or remove player decisions. Sources: [Riot League documentation](https://developer.riotgames.com/docs/lol) and [Riot general policy](https://developer.riotgames.com/policies/general), reverified 2026-07-16, classification **confirmed policy boundary**, revalidate before AI activation, before every new output class/model/provider, when the product audit changes, and before release.
