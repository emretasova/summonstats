# Analysis Engine

Status: Deterministic analysis specification; first statistical core implemented but disconnected

Last updated: 2026-07-16

## Contract

The analysis engine transforms normalized Riot match/timeline facts into versioned findings. It never lets AI, page code, or raw-payload heuristics establish facts.

```text
source payloads
  -> validated DTOs
  -> normalized facts with reliability
  -> deterministic candidate rules
  -> benchmark comparison
  -> confidence/suppression
  -> structured findings
  -> optional localized template or AI explanation
```

## Detectability levels

- **Reliable**: directly present or deterministically derived from documented match/timeline fields.
- **Partially inferable**: reasonable only when multiple facts and confidence conditions agree.
- **Approximate**: useful estimate with known temporal/spatial/role uncertainty.
- **Not safely detectable**: omit; approved data cannot establish it.
- **Prohibited**: never collect, infer, or explain.

| Candidate finding                                       | Level                                            | MVP behavior                                                |
| ------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------- |
| KDA, CS, gold, damage, vision totals supplied by match  | Reliable                                         | Display with source/version                                 |
| Item/rune selection and item purchase order/time        | Reliable when events validate                    | Display fact; avoid causality                               |
| Objective/kill/ward events and participation evidence   | Reliable/partial depending on rule               | Evidence-linked                                             |
| Economy/CS difference at a timeline frame               | Reliable if both participant/role mapping exists | Benchmarkable                                               |
| Lane opponent                                           | Partially inferable                              | Require role and lane-assignment confidence; otherwise omit |
| First purchase after leaving lane / “first recall”      | Approximate                                      | Call early purchase unless recall evidence threshold passes |
| Overextension                                           | Partially inferable                              | Require position/death/team-state rule; never assert intent |
| Recall quality/wave state                               | Approximate/not safely detectable                | Defer; do not promise exact wave analysis                   |
| Missed skillshots/mechanical misplay                    | Not safely detectable                            | Omit                                                        |
| Invisible enemy activity, hidden cooldowns, jungle path | Prohibited                                       | Omit and block upstream features                            |
| Intent, communication, tilt                             | Not safely detectable                            | Omit                                                        |
| Hidden MMR or deserved rank                             | Prohibited/unavailable                           | Omit                                                        |

The fair-play boundary follows [Riot League game policy](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed policy**, revalidate before adding any rule using live, enemy, identity, or alternative-ranking concepts and every release.

## Normalized fact requirements

A fact contains:

- `factType`, match/participant/team references, timestamp or bounded window.
- Typed evidence values and source event/frame references.
- Reliability class and normalizer version.
- Role/opponent confidence where relevant.
- Game version, patch mapping, and data completeness status.

Rules cannot access fields outside their declared fact dependency list. A missing dependency returns `not_evaluated`, not `false`.

## Rule contract

Each rule defines:

- Stable rule ID and semantic version.
- Category: laning, economy, combat, objectives, macro, vision, consistency, or build adaptation.
- Eligible queue/map/champion/role/patch conditions.
- Required/optional facts and minimum reliability.
- Deterministic computation and benchmark cohort/fallback hierarchy.
- Severity/confidence calculation, cooldown/deduplication, and suppression conditions.
- Positive and negative evidence templates.
- Suggested action key and limitations.
- Unit fixtures and golden expected findings.

A rule version is immutable after publication. Corrections create a new version and optional report recomputation.

## MVP rule families

### Reliable

- CS/gold difference at supported frame intervals against the likely lane opponent when role mapping is confident.
- CS per minute and gold efficiency relative to champion/role/rank/patch/duration benchmark.
- Kill participation, death share, damage share, and objective participation when source evidence supports attribution.
- Ward placement/clear totals and timing supplied by normalized facts.
- Item completion/purchase timing versus comparable cohorts.
- Build/rune divergence from common specialist archetypes, phrased as difference rather than mistake.

### Partial/approximate

- Repeated deaths shortly before team objective events.
- Death while substantially separated from nearby allied positions where frame coverage supports it.
- Early purchase timing relative to available gold/economy evidence.
- Measurable performance when team was ahead/even/behind at a prior frame.

These remain behind rule-specific confidence flags and are absent from public MVP output when the evidence is weak.

## Benchmark cohorts

Primary cohort dimensions are champion, normalized role, rank band, patch window, duration bucket, and region scope. Minimum default sample is 500 participants. Fallback order:

1. Same champion/role/rank band/current patch range.
2. Same champion/role/adjacent rank bands/current and previous patch.
3. Same role/rank band/current and previous patch.
4. No benchmark finding if minimum effective sample remains unmet.

Every fallback is recorded and lowers confidence. Outliers are winsorized for robust percentile calculations; raw user values remain visible.

Implemented statistical-core contract (`benchmark-percentile-v1.0.0`):

- Default minimum is 500 effective observations; an invalid observation or an entirely sparse fallback chain returns a typed suppression result.
- Candidate selection is stable and always prefers fallback level 0, then 1, then 2, independent of caller order within different levels.
- Comparison distributions and the observed comparison value are clamped at the 5th and 95th percentiles for rank calculation. The unmodified raw observation remains in the result.
- Midrank percentiles handle ties; allowlisted lower-is-better metrics are inverted after the percentile calculation.
- Confidence combines effective-sample adequacy with explicit fallback penalties. This is evidence confidence, not a probability that the player is “good.”
- Every result states observational/non-causal limitations, selected cohort, sample/effective sample, fallback level, benchmark version, method version, and winsor bounds.

## Finding schema

```text
findingId
findingType / category / severity
time | window
evidence[] { factId, labelKey, value, unit, reliability }
comparisonCohort / sampleSize / percentile or effect
confidence { level, numeric, reasons[] }
repeatCount
suggestedActionKey
ruleVersion / benchmarkVersion / generatedAt
limitations[]
```

Findings never embed free-form factual prose as the source of truth. Localized deterministic templates and AI render the schema.

## Performance Score (experimental private surface; activation deferred)

The connection-free `performance-score-v1.0.0-experimental` calculator is connected through a deterministic worker to private versioned persistence and an owner-only API/BFF/bilingual UI. The repository refuses reads and writes without active RSO-evidenced ownership; the calculator suppresses missing cohorts/evidence and accepts no visibility flag. This is local implementation evidence, not activation: do not enable it on live data until required cohorts, approved ownership, privacy lifecycle, independent calibration/backtests, and deployed private UX evidence pass. Initial private model:

- Lane Execution 20%.
- Resource Efficiency 20%.
- Combat Impact 25%.
- Map and Objective Impact 15%.
- Vision and Information 10%.
- Decision Consistency 10%.

Inputs are robust percentile/residual metrics within the declared cohort. Match result has no direct point bonus; it is context for team state and benchmark interpretation. Each category requires a minimum evidence count; missing categories reweight only within documented limits or suppress the overall score. The UI shows components, percentile, cohort, sample, confidence, evidence, and version. It never claims hidden MMR or deserved rank.

Implemented calculation gates:

- Only the immutable observable metric registry is accepted; category and higher/lower direction are derived from the registry rather than caller-controlled.
- Every contributing metric requires confidence `>=0.60` and effective sample `>=500`.
- A category requires at least two distinct evidence references. A score requires at least four eligible categories and suppresses when missing base weight exceeds 30%.
- Available category weights are renormalized transparently. Confidence remains separate and receives a coverage penalty.
- Duplicate evidence IDs are rejected. Match result, rank, LP, hidden MMR, intent, and prohibited live-information concepts are absent from the metric registry.
- The result visibility is always `private` and includes non-causal/non-MMR limitations and the exact methodology version.

## Repeated-pattern analysis

- A pattern groups same rule family/version across a user-selected 10/20/50 match window.
- Count only findings meeting the configured confidence threshold.
- Weight recent matches transparently; show raw count and covered matches.
- Never analyze a public player's presumed psychology or intent.
- Weekly summaries operate on structured repeated patterns and remain deterministic without AI.

Implemented progress-core contract:

- `repeated-pattern-v1.0.0` requires confidence `>=0.60`, groups stable rule/version/severity keys, counts at most one occurrence per match, returns raw count/covered matches, and separately exposes confidence-weighted 20-match half-life recency.
- `score-trend-v1.0.0` uses an ordered per-match least-squares slope, requires four values by default, and labels only slopes beyond the declared stable threshold.
- `improvement-goal-v1.0.0` evaluates a declared category, direction, target, minimum evidence, and 10/20/50-match rolling mean. It does not infer causes or prescribe a hidden objective.
- `weekly-summary-v1.0.0` filters a bounded weekly period, returns structured top strength/focus patterns and score trend, and never invents prose when data is missing.

Implemented deterministic rule/persistence contract:

- `deterministic-metric-findings-v1.0.0` emits only structured positive/focus findings at declared percentile boundaries from the immutable metric registry. Evidence below `0.60` confidence or 500 effective samples is ignored; the middle band yields no claim.
- The worker receives opaque owner/player references, a SHA-256 source-window identity, validated benchmark metric results, explicit time, and optional prior structured findings. It calculates facts through pure packages and persists only through the owner-authorizing repository; it never receives a raw Riot DTO, API key, email, or PUUID.
- Reports are unique on owner/player/source-window/analysis version. Duplicate delivery returns the prior result. Every score is private and either fully computed or explicitly suppressed.
- Active goals are reevaluated from stored computed category snapshots using their declared 10/20/50 window and minimum-snapshot gate. Achievement cannot be supplied by the browser.
- `performance-calibration-v1.0.0` reports sample coverage, percentile-decile distortion, cohort fallback rate, monotonic violations, score bounds/suppression, and paired time-split stability. Synthetic passing fixtures prove the harness only; production activation requires representative datasets and reviewed reports.

## Testing

- Normalizer contract fixtures for every supported DTO/schema version.
- Rule unit tests for positive, negative, boundary, missing-fact, and ambiguous-role cases.
- Golden report snapshots keyed by rule/benchmark version.
- Property tests for score bounds, missing-category behavior, and deterministic repeatability.
- Statistical tests for cohort fallback, percentile calibration, winsorization, and minimum samples.
- Leakage tests ensure raw future events are not used by timestamped “state before event” rules.
- Policy regression cases contain prohibited concepts and must yield no rule/output.
- Human analyst review of a stratified sample before a rule graduates from experimental to public.
