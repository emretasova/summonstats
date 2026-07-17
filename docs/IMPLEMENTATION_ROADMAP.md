# Implementation Roadmap

Status: Approved sequence; M1/M2 and release-gated M3 preparation in progress; M4/M5/M6 locally complete; M7/M8 approval-gated preparation in progress

Last updated: 2026-07-16

## Sequencing rule

No milestone starts before its predecessor's data, policy, and operational acceptance criteria pass. Approval-sensitive capabilities remain feature-flagged off even when code exists. Product implementation begins only after the planning corpus is approved.

## M0 — Documentation baseline

Deliver this planning corpus, official-source register, decisions, risks, and execution plan. Validate completeness and stop for owner review. No packages or application code.

Exit criteria:

- All required files exist and cross-link.
- Riot claims have official URL, verification date, classification, and revalidation trigger.
- Architecture, public contracts, data layers, retention, algorithms, jobs, quality, security, and gates are decision-complete.
- `git diff --check` passes and no unapproved application artifacts exist.

## M1 — Fixture-isolated approval prototype

Initialize pnpm/Turborepo, Next.js web, shared UI/contracts/config, and quality tooling. Build responsive English/Turkish flows for homepage/search, profile, match, champion, matchup, specialist leaderboard/profile, admin sign-in shell, and legal pages using a strictly isolated demo provider.

Production-key application package includes a verified domain, Terms, Privacy, deletion contact, Riot notice, screenshots/video, source inventory, feature inventory, and user-flow description. GitHub alone is not submitted as the product demonstration.

Exit criteria: hosted prototype and legal pages; demo labeling/no-production-fallback tests; E2E/a11y/visual/build pass; production application submitted.

## M2 — Private real-data foundation

Add Fastify API, worker, Drizzle/PostgreSQL, Redis/BullMQ, object storage, source adapters, schema validation, rate budgets, Wave 1 routing, identity/match normalization, monitoring, and admin job visibility. Use a development/personal key only in private staging.

Exit criteria: routing/contract/rate/idempotency/DLQ/deletion tests; successful private end-to-end profile ingestion; secrets/client-bundle audit; restore and schema-drift drill.

## M3 — Wave 1 public analytics MVP

Contract, generated-client, fail-closed provider, and UI-state preparation may occur before approval. Only after production-key approval may real data be enabled for EUW1, KR, TR1, and NA1. Add high-elo discovery, Specialist Score v1, build/rune/matchup projections, limited deterministic findings, freshness UX, and operational dashboards.

Exit criteria: Riot feature inventory current; production approval recorded; no fixture fallback; Wave 1 smoke/load/bilingual/accessibility checks; score methodology review; deletion/suppression and outage drills.

## M4 — Accounts and RSO

Add application users, saved content, preferences, export/deletion, and device model. Integrate RSO only after Riot approval and prove ownership with the approved flow.

Local implementation: account/session/preference/saved-link/privacy/device tables, fail-closed email auth, database-backed account/session repositories, ownership-safe saved content, idempotent privacy submission, deletion-time revocation, current-session logout, opaque devices, atomic Redis mutation budgets, sanitized diagnostics, an opt-in real-Redis suite, separately lease-fenced execution/outbox repositories, fixed BullMQ identity with early-consumer receipt recovery, periodic lease heartbeat, a fail-closed live dispatcher/processor runtime, AES-256-GCM gzip exports in private Supabase storage, owner-only download and expiry cleanup, idempotent account purge, verified Riot deletion suppression/rebuild scheduling, opaque DLQ/deletion IDs, database-authorized audited replay, and the bilingual account UI/BFF are implemented. Transactional email, managed-service deployment/browser proof, executed Redis restart/load/telemetry evidence, object-store lifecycle proof, restore drills against managed backups, and all RSO work remain external gates.

Exit criteria: approval and security review, authz matrix, link/unlink/revoke races, ownership language, export/deletion tests.

## M5 — Personal analysis

Expand deterministic rule coverage, benchmarks, repeated patterns, private Performance Score, goals, and weekly deterministic summaries. Require statistical calibration and minimum cohort evidence before each score surface.

Local implementation: `@summonstats/analysis` provides the allowlisted metric registry, 500-effective-sample cohort fallback, winsorized percentiles, versioned threshold findings, private score suppression/reweighting, repeated patterns, trends, rolling goals, weekly summaries, and a calibration report harness. Migration `0008`, the database repository, analytics worker, authenticated API/OpenAPI/generated SDK, exact BFF paths, and bilingual account panel carry these projections end to end using opaque owner/player references. Reads and writes require active RSO-evidenced ownership; export/purge includes all private-analysis data; missing ownership, cohorts, or evidence fails closed. The implementation remains inactive until approved RSO, M2 normalized facts, representative production cohorts, independent formula/historical/time-split review, and deployed private UX/a11y evidence exist.

## M6 — AI explanation

Add provider adapters, strict structured schemas, evidence validation, privacy/cost controls, caching, evaluation, and deterministic fallback. Roll out by locale/percentage only after golden/red-team review.

Local implementation: `@summonstats/ai` canonicalizes only confidence-qualified findings, evidence, limitations, and allowlisted action references; rejects identity, credential, prompt-injection, unsupported-number, and prohibited-gameplay content; validates exact English/Turkish output; and supplies deterministic fallback under provider, timeout, budget, validation, or cost failure. Migration `0009`, the owner-only lease-fenced repository and worker, authenticated API/OpenAPI/generated SDK, exact BFF mutation, bilingual evidence-primary panel, `account-export-v3`, and purge/cancellation lineage carry the result end to end. Runtime mode is disabled by default; deterministic and allowlisted HTTPS provider modes require explicit rollout and durable cache/budget ports. External activation still requires approved ownership and normalized M5 findings, provider privacy/legal/data-control review, managed adapters, credentials, real-provider golden/red-team/cost/retention evidence, current Riot feature audit, and deployed bilingual accessibility evidence.

## M7 — Windows companion

Submit exact live behavior for Riot review, then build Tauri local adapter, secure pairing/relay, offline local mode, three-alternative rules, device revocation, signed installer/update, and privacy disclosure. No overlay or enemy memory/cooldown/location controls.

Local preparation: `@summonstats/companion-core` implements closed self/game normalization, self/team manual inputs, 1 Hz poll scheduling, end-plus-ten-minute cleanup, zero-to-three alternatives, policy-safe relay deltas, and 128-bit/five-minute/single-use hash-only pairing primitives. `apps/companion` is a bilingual fixture-only Vite review surface with `connect-src 'none'`; its only runtime mode fixes Game Client, relay, pairing, Tauri and distribution to disabled. API/OpenAPI/SDK expose the proposed two official subset endpoints and disabled capability for product review. Native Rust/Tauri, local HTTPS adapter, credentials, relay, persistence, signed update/distribution and Windows tests remain blocked on exact Riot review and prerequisites.

## M8 — Regional and commercial expansion

Enable EUN1/BR1/JP1/OC1/LA1/LA2 after routing/operational validation, then SEA/remaining platforms. Add manually verified profiles and monetization only after applicable Riot approval. Evaluate an analytics store using measured PostgreSQL evidence.

Local preparation: `@summonstats/expansion` maps all 16 platforms to explicit Wave 1/2/3 and regional clusters while fixing them configured-disabled. Pure evaluators require approval/key, route, rate budget, deletion, monitoring, policy, previous-wave, free-tier, transformative-content, billing/legal, manual-review/RBAC/retention/appeal/consent and no-automated-matching evidence. PostgreSQL remains selected unless two consecutive optimized measured months miss SLO; no vendor is auto-selected. API/OpenAPI/SDK expose only these fail-closed capability states. No platform, verified claim, paid tier, checkout, entitlement or analytics store is enabled.

## Background job catalogue

Conventions for every job:

- Idempotency key is unique on job type, subject/scope, source window, and method/config version.
- Scheduler deduplicates before enqueue; database uniqueness/transactions make duplicate delivery harmless.
- Retry transient 408/429/5xx with capped exponential backoff/full jitter; 429 always honors `Retry-After`; ordinary 4xx is terminal.
- Rate budget is declared by endpoint/method and platform or regional cluster; jobs cannot bypass the shared manager.
- Interactive refresh outranks scheduled discovery, but per-class quotas prevent starvation.
- Terminal failure enters DLQ with safe error, source reference, and admin replay; dashboards alert on age/rate.

| Job                            | Trigger / default schedule                              | Priority                 | Idempotency and staleness                                     | Riot budget / failure visibility                       |
| ------------------------------ | ------------------------------------------------------- | ------------------------ | ------------------------------------------------------------- | ------------------------------------------------------ |
| Patch detection                | Hourly; manual                                          | High maintenance         | `patch:locale:hour`; stale after 2h                           | Data Dragon; alert after 3 failures/version mismatch   |
| High-elo player discovery      | Hourly per enabled platform; manual                     | Discovery                | `ladder:platform:tier:window`; stale 2h                       | LEAGUE-V4; platform budget, dashboard count/delta      |
| Riot identity resolution       | Search/discovery/7-day refresh                          | Interactive or discovery | `identity:platform:puuid/currentRiotId`; stale 7d             | ACCOUNT/SUMMONER; distinct not-found/suppressed/DLQ    |
| Match-ID collection            | Search, every 2h active high-elo, manual                | Interactive/background   | `matchIds:puuid:start/end`; cursor prevents overlap; stale 2h | MATCH-V5 regional; cursor/error dashboard              |
| Match ingestion                | New ID; repair/replay                                   | Interactive/background   | `match:matchId:sourceSchema`; immutable success               | MATCH-V5 regional; quarantine invalid DTO, DLQ         |
| Timeline ingestion             | Eligible new match; repair                              | Interactive/background   | `timeline:matchId:sourceSchema`; immutable success            | MATCH-V5 regional; independent completeness status     |
| Match normalization            | Raw object durable                                      | Ingestion                | `normalize:matchId:parserVersion`; transaction/upsert         | No Riot call; schema failure quarantine/alert          |
| Timeline normalization         | Raw timeline durable                                    | Ingestion                | `normalizeTimeline:matchId:parserVersion`                     | No Riot call; fact-quality metrics/DLQ                 |
| Rank refresh                   | Interactive if >15m high-elo/>2h searched; scheduled 2h | Interactive/background   | `rank:platformAccount:bucket`; staleness by class             | LEAGUE-V4 platform; freshness dashboard                |
| Mastery refresh                | Profile request or daily active                         | Background               | `mastery:platformAccount:day`; stale 24h                      | MASTERY-V4; profile freshness/DLQ                      |
| Champion-role assignment       | Participant normalization/reprocess                     | Analytics                | `role:matchId:participant:version`                            | No Riot call; ambiguity distribution alert             |
| OTP classification             | Eligible input change; every 6h                         | Analytics                | `otp:account:window:configVersion`; stale 6h                  | No Riot call; eligibility reasons and audit            |
| Specialist Score               | Classification/input change; every 6h                   | Analytics                | `specialistScore:account:champion:role:methodVersion`         | No Riot call; invariant/stat failure blocks publish    |
| Leaderboard build              | Score batch complete; every 6h                          | Analytics                | `leaderboard:scope:window:methodVersion`; atomic swap         | No Riot call; watermark/entry count dashboard          |
| Build aggregation              | Normalized match increment; nightly reconcile           | Analytics                | `buildAgg:partition:methodVersion`; additive watermark        | No Riot call; sample/source drift dashboard            |
| Rune aggregation               | Normalized match increment; nightly reconcile           | Analytics                | `runeAgg:partition:methodVersion`                             | No Riot call; sample/source drift dashboard            |
| Matchup aggregation            | Confident role/opponent facts; nightly                  | Analytics                | `matchupAgg:partition:methodVersion`                          | No Riot call; excluded ambiguity count                 |
| Benchmark calculation          | Nightly and patch threshold                             | Analytics                | `benchmark:cohort:watermark:version`; atomic publish          | No Riot call; min-sample/calibration report            |
| Analysis report                | Match normalization/owner request/reprocess             | Interactive/background   | `analysis:match:subject:ruleSetVersion`                       | No Riot call; per-rule evaluated/suppressed/errors     |
| Performance Score              | M5 private request/benchmark update                     | Background               | `performance:match:subject:methodVersion`                     | No Riot call; hard sample gate and audit               |
| Recommendation materialization | Aggregate publish/on demand                             | Analytics                | `recommendation:scenario:watermark:methodVersion`; TTL 12h    | No Riot call; source redistribution visible            |
| Stale-profile refresh          | Popular/saved/eligible scan every 30m                   | Background               | `staleProfile:account:bucket`; policy per source              | Calls delegated source jobs; queue/freshness dashboard |
| Retry dispatcher               | Delayed retry schedule                                  | Same as original         | Original idempotency key/attempt cap                          | Shared manager; retry reason/age metrics               |
| DLQ alert/replay               | Immediate alert, manual replay                          | Operations               | Replay creates audited attempt, same domain key               | No bypass; unresolved count/age alert                  |
| Aggregate rebuild              | Method/config change, deletion, manual                  | Low/backfill             | `rebuild:projection:partition:version`; atomic swap           | No Riot calls unless explicitly approved repair        |
| GDPR/deletion                  | Verified request/Riot identifier                        | Highest operations       | `deletion:subject:request`; suppression first                 | Cancels source calls; SLA/audit alert                  |
| Raw cleanup                    | Daily lifecycle reconciliation                          | Maintenance              | `cleanup:sourceObject:expiryDay`; verify normalized/hold      | Object storage; overdue bytes/count alert              |
| Cache cleanup                  | TTL plus daily orphan scan                              | Maintenance              | Scoped key/version; safe repeat                               | Redis/CDN; orphan count                                |
| Live-session cleanup           | End event +10m and minute sweeper                       | Highest live             | `liveCleanup:session:endVersion`; revoke once                 | No Riot call; lingering session critical alert         |

Schedules and thresholds are defaults, versioned/configurable through admin. Production concurrency is derived from observed rate headers and cost budgets, never hard-coded as permission.

## Validation progression

- M1: baseline lint/type/unit/E2E/a11y/visual/build.
- M2: add contract, Riot routing/rate, database integration, worker idempotency/DLQ, deletion, resilience.
- M3: add statistical simulations/goldens, load, Wave 1 smoke, policy/compliance evidence.
- M4+: add auth/RSO, AI evaluation, and companion Windows/security suites described in [TESTING_STRATEGY.md](TESTING_STRATEGY.md).

## Rollback and recovery

- Prefer forward-compatible migrations and feature-flag disablement.
- Do not deploy destructive schema change with the only copy of data; backfill, verify, cut over, then remove in a later release.
- Preserve normalized facts when derived methods fail; atomically swap rebuilt projections.
- Pause only affected source/cluster queues on Riot degradation.
- Revoked/absent production key stops real ingestion; it never activates demo paths.
- API termination invokes the purge runbook in [SECURITY_AND_PRIVACY.md](SECURITY_AND_PRIVACY.md).
