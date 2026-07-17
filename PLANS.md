# SummonStats Living Execution Plan

Last updated: 2026-07-16

## Goal

Deliver a production-oriented League of Legends public analytics platform that uses real supported Riot data, explains the limits of its evidence, and can later add personal coaching, AI explanations, and a compliant Windows second-screen companion without redesigning identity, ingestion, or scoring foundations.

## Scope

The first public MVP covers EUW, KR, TR, and NA; Ranked Solo/Duo; region plus Riot ID search; player profiles; recent matches; role-aware champion and matchup aggregates; build/rune archetypes; specialist discovery; and limited deterministic post-game findings. English is canonical and Turkish is first-class.

## Non-goals for the MVP

- Riot account ownership claims, RSO, subscriptions, or premium entitlements.
- AI-generated coaching, Performance Score, improvement goals, or weekly reports.
- Windows companion, overlay, live relay, or Spectator API scouting.
- Custom games, Arena, non-ranked queues, hidden MMR, server-strength rankings, or causal item claims.
- Separate admin application, microservices, Kubernetes, ClickHouse, or TimescaleDB.

## Architectural decisions

- pnpm/Turborepo TypeScript monorepo with Next.js web, Fastify API, BullMQ worker, and deferred Tauri companion.
- PostgreSQL/Drizzle is the system of record; object storage retains compressed raw payloads for 30 days; Redis coordinates queues and Riot budgets.
- Supabase supplies managed PostgreSQL/object storage, Vercel hosts web, and Railway hosts API/worker/Redis.
- Application authentication is independent from Riot identities. RSO later proves a user-to-PUUID ownership link.
- Public reads are cache-first with stale-while-revalidate; expensive refreshes are asynchronous.
- Derived metrics, findings, and scores carry sample, cohort, confidence, version, generation time, and limitations.
- Specialist Score excludes rank/LP from the formula to avoid resembling an alternative skill ladder.

See [docs/DECISIONS.md](docs/DECISIONS.md) for rationale and review triggers.

## Milestones

### M0 — Planning baseline

- [x] Inspect the repository and preserve the existing logo asset.
- [x] Configure the approved GitHub origin.
- [x] Research official Riot documentation and policy.
- [x] Create and cross-link the required planning documents.
- [x] Owner reviews the planning corpus and authorizes application implementation.

Acceptance: all required files exist; no package manifest or application code exists; official Riot claims include source metadata; `git diff --check` passes.

### M1 — Approval prototype

- [x] Initialize the approved monorepo and shared quality configuration.
- [x] Build bilingual homepage, search, player, match, champion, specialist, and legal-page flows with isolated fixtures.
- [x] Make every fixture surface visibly identify demo data and disconnected Riot API state.
- [x] Add production-server Playwright, axe, keyboard, responsive, and visual-regression coverage.
- [x] Add local documentation validators and the first least-privilege CI workflow.
- [ ] Publish a domain-verifiable prototype with Terms, Privacy, deletion contact, and Riot disclaimer.
- [ ] Submit the production-key application and record the reviewed feature inventory.

Acceptance: critical flows pass Playwright, accessibility, responsive, and visual tests; production mode cannot load fixtures; Riot application materials match the implemented feature set.

Validation: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm test:a11y`, `pnpm test:visual`, `pnpm build`.

Frontend redesign stream:

- [x] FE-0 audit, nested frontend documentation, page map/specifications, and
      recursive document validation.
- [x] FE-1 replaceable design registry/tokens/primitives/recipes/states/media,
      static Data Dragon boundary, review-only asset gate, and development-only
      Design Lab. The explicit icon/search/popover/drawer/table and data/gaming
      recipe inventory is complete.
- [x] FE-2 locale-correct shared app shell, mobile navigation, global search
      entry, explicit demo/local/policy disclosures, and exhaustive state mapping.
- [x] FE-3 signed-out homepage presenter with a review-only static poster;
      the unoptimized source video is never served and transcoding remains an
      optional rights/tooling-gated enhancement.
- [x] FE-4 public analytics page migrations and semantic routes, with
      contract-missing sections rendered as explicit capability gates; P14
      includes localized maintenance/suppression/policy/global-error states.
- [x] FE-5 account route decomposition over the existing no-store BFF,
      public save actions, BFF-derived disabled/ready states and mocked-network
      ready browser evidence.
- [x] FE-6 admin contract gate audit; no admin route is created until the
      required authorization/read contracts exist.
- [x] FE-7 companion review-theme alignment; native/live capability remains
      physically disabled.
- [x] FE-8 compatibility CSS, legacy component, Tailwind, dead-code and typed
      identifier-free telemetry closure. The current ID-by-ID truth is recorded
      in `docs/frontend/CLOSURE_MATRIX.md`.
- [ ] Record manual EN/TR screen-reader and 200% browser-zoom evidence.
- [ ] Complete review-only media rights and legal-copy owner review.

### M2 — Private real-data foundation

- [x] Implement initial schema-first `/v1` system/player-resolution contracts and generated OpenAPI.
- [x] Generate a pinned TypeScript SDK from the Fastify OpenAPI artifact with drift checks.
- [x] Add remaining match, champion-role, matchup, specialist, and refresh-mutation contracts.
- [x] Implement every supported platform/cluster route and header-aware failure/retry primitives.
- [x] Implement Redis-coordinated Riot rate budgets with fake-clock window tests.
- [x] Create the first additive identity, platform, rank, source-object, job, audit, deletion, suppression, and projection-lineage schema plus migration.
- [x] Add normalized match, participant, timeline, and derived path schemas.
- [x] Establish BullMQ queue names, capped retry defaults, deterministic deduplication identity, safe execution, and terminal DLQ boundaries.
- [ ] Connect durable job-run repositories, processors, Redis rate budgets, and audited DLQ replay controls.
- [x] Store and expire compressed raw payloads; normalize queue `420` only.
- [x] Run one owner-selected private Wave 1 ingestion with a development key and verify profile, queue-420 match, timeline, mastery, and aggregate projections without exposing restricted identifiers.

Acceptance: route matrix and official fixtures pass contract tests; duplicate jobs are harmless; 429 responses honor `Retry-After`; secrets never reach browser or fixtures.

Validation: add `pnpm test:contract`, `pnpm test:riot`, `pnpm test:database`, `pnpm db:check`, `pnpm test:integration`, and `pnpm test:worker` to the baseline commands.

### M3 — Wave 1 public MVP

- [x] Implement release-gated public player/read and refresh-status contracts with a generated SDK.
- [x] Add a fail-closed server-only web API boundary while `demo` remains the only active mode.
- [x] Expose the release-gated champion-role, matchup, and specialist contracts
      through loopback-only semantic `/local/{locale}` pages with no fixture
      fallback.
- [ ] Gate release on an approved production key.
- [ ] Enable real regional search and on-demand refreshes.
- [ ] Publish player, match, champion-role, matchup, build/rune, and specialist views.
- [ ] Publish Specialist Score v1 and confidence/methodology disclosures.
- [ ] Enable limited deterministic findings with evidence and limitations.
- [ ] Operate dashboards for Riot budgets, queues, freshness, errors, and DLQ.

Acceptance: no fixture fallback; all Wave 1 routing tests pass; freshness and failure states are user-visible; compliance checklist is signed off; English and Turkish critical flows meet WCAG 2.2 AA.

### M4 — Accounts and ownership

- [x] Add the first physical application-user, email-auth, preference, saved-link/matchup, privacy-request, role, session, and device boundaries.
- [x] Keep email authentication disabled by default and fail closed on incomplete/unsafe runtime configuration.
- [x] Publish authenticated account/preferences/privacy capability contracts with opaque IDs and `no-store` responses.
- [x] Implement an explicit database-backed account repository, revocable Auth.js session resolver, exact-origin mutation guard, and fail-closed API runtime selection.
- [x] Implement ownership-safe saved-player/matchup API contracts and durable, idempotent privacy job submission with immediate session/device revocation for deletion.
- [x] Add the bilingual Next.js account UI and a fail-closed BFF with an exact route/method matrix, one-cookie forwarding, same-origin mutation checks, bounded JSON, and no fixture fallback.
- [x] Add current-session logout, active-device list/revocation, host-cookie expiry, and a hashed distributed mutation-budget contract that fails closed without an atomic store.
- [ ] Connect a reviewed transactional-email sender and managed PostgreSQL environment; prove the service-backed session path through deployed browser integration.
- [x] Add an explicitly selected lazy Redis account-budget adapter with atomic fixed-window consumption, strict key/result validation, production TLS checks, and startup/shutdown lifecycle handling.
- [x] Add an opt-in real-Redis suite for concurrency, expiry, client replacement, and closed-client behavior plus a versioned sanitized diagnostics event contract.
- [x] Add an additive privacy-job lease/fencing migration, durable PostgreSQL claim/retry/completion/DLQ repository, and storage-independent worker adapter without activating external processors.
- [x] Add a separately lease-fenced privacy outbox, deterministic prepared BullMQ identity, bounded batch dispatcher, publish-before-ack consumer recovery, retry, and terminal DLQ handling.
- [ ] Run the account mutation-budget suite against isolated managed Redis and prove server restarts, multi-replica abuse load, expiry behavior, and a reviewed telemetry exporter/dashboard.
- [x] Implement AES-256-GCM export storage/download/expiry, deletion purge adapters, a fail-closed BullMQ dispatcher/processor runtime, lease heartbeat, audited tombstoning/suppression/rebuild scheduling, verified Riot deletion, and authorized DLQ replay with credential-free recovery drills.
- [ ] Obtain RSO approval and implement authorization-code flow with state, nonce, and approved client authentication.
- [ ] Prove Riot-account ownership only through RSO and support unlink/revoke.

Acceptance: account deletion and Riot GDPR requests erase direct data, suppress reingestion, and schedule affected aggregate rebuilds. The credential-free implementation and PGlite drills pass; managed-service execution, deployed browser proof, transactional email, and RSO approval remain external activation/exit gates.

### M5 — Personal analysis

- [x] Add a connection-free, versioned statistical core with an explicit observable-metric registry, three-level cohort fallback, a 500-effective-sample gate, 5% winsorized comparison percentiles, and recorded limitations.
- [x] Implement an experimental private Performance Score calculator with documented category weights, per-category evidence gates, bounded missing-category reweighting, confidence, and no match-result input.
- [x] Implement confidence-filtered repeated patterns, deterministic score trends, rolling goal evaluation, and structured weekly summaries without AI prose.
- [x] Add versioned deterministic metric rules and narrow-to-broad benchmark cohort contracts with hard confidence/sample suppression.
- [x] Add an owner-only private Performance Score contract and UI that can display a score only after the hard cohort gates pass; keep live activation disabled.
- [x] Add private goal creation/state changes, rolling evaluation, trend tracking, and weekly deterministic summaries.
- [x] Persist versioned benchmarks/findings/private scores/goals/summaries through an idempotent worker/repository path restricted to active RSO-backed ownership; include every row in export and purge.
- [x] Add a deterministic calibration/backtest report harness for sample coverage, percentile distribution, fallback rate, monotonicity, bounds, suppression, and time-split stability.
- [ ] Complete independent statistical review, Monte Carlo calibration, leakage tests, historical backtests, and private bilingual UX/a11y evidence before enabling a score surface.

Local acceptance: physical schema, owner authorization, API/OpenAPI/SDK, exact BFF routes, bilingual private UX, deterministic worker/persistence, rolling goals, export/purge, golden rules and synthetic calibration pass locally. Approved RSO, representative normalized production data, independent review, historical/time-split report evidence, and deployed assistive-technology proof remain mandatory activation/exit gates; no live score is enabled.

### M6 — AI explanations

- [x] Add provider-independent structured generation, strict output validation, bounded cost policy, deterministic cache keys/in-flight collapse, and localized deterministic fallback.
- [x] Ensure canonical requests contain only confidence-qualified structured findings, evidence, limitations, and allowlisted actions rather than raw payloads, identities, credentials, or arbitrary client prompts.
- [x] Persist private explanation requests/results through a deduplicated, lease-fenced, retry-safe owner repository and worker using opaque job input.
- [x] Add authenticated `202` API/OpenAPI/generated-SDK creation, exact BFF routing, and an evidence-primary English/Turkish private UI without enabling a provider.
- [x] Extend owner export to `account-export-v3` and make account/Riot purge and queued-work cancellation cover explanations.
- [x] Add default-off deterministic/HTTP runtime modes with explicit locale rollout, provider allowlist, privacy-review acknowledgement, durable cache/budget ports, and complete kill switch.
- [x] Add golden, adversarial, provider-boundary, grounding, budget, cache, fallback, lease/fencing, contract, and policy-corpus tests.
- [ ] Complete independent provider legal/privacy and Riot product-audit review, managed cache/budget integration, real-provider English/Turkish evaluation and cost/retention evidence, and deployed bilingual accessibility proof before enabling external generation.

Local acceptance: the provider-independent core, strict schemas, safe HTTP boundary, cost/cache/fallback controls, private persistence/worker/API/BFF/UI, export/purge lineage, and deterministic evaluation suite pass locally. External generation remains disabled until approved RSO-backed inputs, normalized validated findings, reviewed provider data controls, managed durable adapters, credentials, real-provider evaluation, current Riot product audit, and deployed accessibility evidence exist.

### M7 — Companion and second screen

- [ ] Re-submit the live feature inventory to Riot before implementation/release.
- [ ] Build the signed Tauri application around documented Live Client Data only.
- [x] Add a connection-free protocol core for approved self/game normalization, closed manual inputs, 1 Hz polling, ten-minute cleanup, zero-to-three alternatives, minimized relay deltas, and 128-bit/five-minute/single-use hash-only pairing.
- [x] Add a bilingual fixture-only companion review app with a no-network CSP and hard-disabled Game Client, relay, pairing, Tauri and distribution capability state.
- [ ] After Riot review, implement the native local adapter, secure persisted pairing, ephemeral relay, offline native view, revocation, Windows credential storage, signed updates, and Windows matrix.
- [x] Exclude overlays, enemy cooldown/location memory, hidden information, automated input, LCU, arbitrary URLs, and target tracking through closed schemas and policy tests.

Local preparation acceptance: companion-core normalization/policy/polling/cleanup/recommendation/relay/pairing tests pass, the fixture review app builds and renders in English/Turkish, and the API capability is fixed disabled. Exact Riot feature review, approved fields/endpoints/examples, Rust/MSVC/Tauri prerequisites, native security implementation, managed relay/device persistence, Windows testing, privacy capture, signing certificate and signed distribution remain mandatory M7 exit gates.

### M8 — Expansion

- [ ] Enable EUNE, BR, JP, OCE, LAN, and LAS, then SEA platforms after operational validation.
- [x] Model every supported platform in explicit Wave 1/2/3 configuration and require production approval/key, route, budget, deletion, monitoring, policy and prior-wave evidence before reporting activation eligibility; keep every platform disabled.
- [ ] Add manually verified profiles and approved monetization after applicable Riot review.
- [x] Add a manual-only verified-profile gate and a meaningful free-tier catalogue while keeping verification, paid tiers, prices, checkout, entitlements and billing absent.
- [ ] Evaluate a separate analytics store using measured PostgreSQL evidence.
- [x] Add a deterministic decision evaluator that retains PostgreSQL unless two consecutive optimized monthly reviews miss SLO; it never chooses or provisions a vendor automatically.

Local preparation acceptance: the complete region catalogue, activation blockers, free-tier/commercial gate, manual-verification gate, analytics-store decision rule, public fail-closed capability schema, OpenAPI and generated SDK pass locally. Wave 1 operational evidence, platform-by-platform route/load/deletion/monitoring proof, Riot audit/approval, verification consent/RBAC/appeal/retention workflow, approved billing/legal terms, two months of PostgreSQL measurements, and explicit owner activation remain M8 exit gates.

## Dependencies and gates

| Dependency                  | Needed by | Gate                                         |
| --------------------------- | --------- | -------------------------------------------- |
| Domain and DNS              | M1        | Ownership verification and legal pages       |
| Riot developer key          | M2        | Private development only                     |
| Riot production key         | M3        | Mandatory before public real-data alpha/beta |
| Riot Sign On approval       | M4        | Mandatory before ownership verification      |
| Supabase, Vercel, Railway   | M1–M3     | Managed infrastructure accounts              |
| Sentry and PostHog          | M1–M3     | Monitoring/privacy configuration             |
| Transactional email         | M4        | Magic-link authentication                    |
| AI provider credentials     | M6        | Optional and server-side only                |
| Windows signing certificate | M7        | Trusted companion distribution               |

## Progress reporting

Update [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) after every work session. Record new architectural choices in [docs/DECISIONS.md](docs/DECISIONS.md), and policy or product uncertainty in [docs/RISKS_AND_ASSUMPTIONS.md](docs/RISKS_AND_ASSUMPTIONS.md).

## Decision log

- 2026-07-14: Public analytics chosen as the first MVP.
- 2026-07-14: Managed startup infrastructure chosen.
- 2026-07-14: Assume no Riot approval exists yet; gate public use accordingly.
- 2026-07-14: Remove rank/LP from Specialist Score and keep it as official display/filter/tie-break data.
- 2026-07-14: Defer risky enemy-location/recall memory features pending Riot review.
- 2026-07-15: Start M2 with a credential-free, fail-closed Fastify boundary and verified routing/rate-limit primitives; defer live Riot endpoint adapters until the official reference is captured for private staging.
- 2026-07-15: Permit M3 contract/UI integration work before approval, but separate it from activation; all public Riot-backed reads remain disabled until production-key and product-audit gates pass.
- 2026-07-15: Begin the physical M2 data/worker layer with additive Drizzle migrations and connection-free BullMQ policies; keep database, Redis, processors, and source ingestion unconfigured until their adapters and operational tests exist.
- 2026-07-15: Begin M4 preparation with Auth.js email-only application identity, physical ownership-evidence constraints, and opaque account/privacy contracts; keep email disabled until its managed services are configured and keep RSO provider/claims impossible pending separate approval.
- 2026-07-15: Continue M4 with independently disabled database account mode, revocable Auth.js cookie sessions, a Next.js BFF boundary, exact-origin mutations, ownership-safe saved content, and transactional privacy jobs; do not represent accepted jobs as completed export/purge work.
- 2026-07-15: Implement the disabled-by-default account BFF and bilingual account/preferences/saved-content/privacy UI; proxy only allowlisted account operations, forward one host-only session cookie, and show no fictional private data when unavailable.
- 2026-07-15: Add opaque active-device controls and current-session logout across database/API/BFF/UI; expire only the forwarded host cookie after server revocation, and keep budgeted account mutations unavailable until an atomic distributed rate store is wired.
- 2026-07-15: Add the explicit `ACCOUNT_RATE_LIMIT_MODE=redis` runtime, one-command Lua fixed-window adapter, production TLS validation, and fail-before-listen Redis lifecycle; retain managed Redis concurrency/restart/load evidence as the activation gate.
- 2026-07-15: Add a separate `TEST_REDIS_URL` integration suite that cannot silently skip, plus identifier-free versioned diagnostics-channel events; keep the suite unexecuted and activation blocked until an isolated real Redis endpoint is supplied.
- 2026-07-15: Add hashed lease-token fencing to durable privacy jobs, recover stale claims through bounded attempts, persist retry/DLQ outcomes, and compose the database repository with storage/purge ports; keep all destructive/external adapters and the live dispatcher disabled.
- 2026-07-15: Add a second hashed lease for PostgreSQL-to-BullMQ dispatch, reuse the durable idempotency key as a fixed BullMQ job ID, and let an early consumer atomically record the dispatch receipt; keep Redis connections and runtime registration disabled.
- 2026-07-15: Complete the local M4 privacy lifecycle with encrypted 24-hour exports, authenticated download, expiry cleanup, idempotent direct-data purge, verified Riot subject suppression, projection-rebuild scheduling, lease heartbeat, fail-closed live worker construction, opaque DLQ/deletion IDs, and database-authorized audited replay; retain managed-service, email, and RSO gates.
- 2026-07-16: Begin M5 with a connection-free deterministic analysis package: allowlisted observable metrics, minimum-sample cohort fallback, winsorized percentile comparison, private score suppression/reweight rules, repeated patterns, trends, goals, and structured weekly summaries; expose none of it until normalized data, persistence, ownership authorization, calibration, and UX gates pass.
- 2026-07-16: Complete the local M5 boundary with physical versioned projections, hard RSO-backed owner authorization, deterministic worker/rules, private API/BFF/bilingual UI, rolling goal updates, account-export-v2/purge coverage, and a fail-closed calibration report; retain RSO, real normalized cohorts, independent review, historical backtests, and deployed a11y as activation gates.
- 2026-07-16: Complete the local M6 boundary with a provider-independent grounded-explanation package, strict identity/prompt/output policy, cost/cache/fallback controls, a lease-fenced private repository/worker, authenticated API/BFF/bilingual UI, account-export-v3/purge coverage, and a default-off runtime; retain ownership, normalized findings, provider privacy/legal review, managed budget/cache, product audit, real-provider evaluation, and deployed a11y as activation gates.
- 2026-07-16: Begin M7 only as a review-safe preparation boundary: implement connection-free policy/polling/recommendation/relay/pairing primitives and a bilingual no-network fixture app, while keeping native Tauri, Live Client access, pairing/relay persistence, signing and distribution impossible until exact Riot review.
- 2026-07-16: Begin M8 only as fail-closed preparation: model all region waves, free-tier/commercial and manual-verification gates, and a measured analytics-store decision rule; do not enable a platform, profile claim, payment, entitlement or new data store without external evidence and explicit activation.
- 2026-07-16: Add a production-forbidden loopback Riot mode that reuses production endpoint, normalization, aggregation and read contracts; keep the first real developer-key run owner-controlled and retain production approval, managed infrastructure and explicit activation as separate gates.
- 2026-07-16: Pin Next.js development and builds to Webpack with TypeScript source extension aliases until Turbopack can prove the full ESM workspace graph without duplicated contracts or changed server semantics.
- 2026-07-16: Complete the first private infrastructure smoke with local PostgreSQL migrations, Redis/BullMQ readiness, loopback API/web responses and a secret-free Riot credential probe; retain one owner-selected real player refresh as the remaining M2 data-path proof.
- 2026-07-16: Move current SUMMONER/LEAGUE ingestion to PUUID-only routes, accept non-negative Champion Mastery levels beyond 10, add migration `0012`, and bump the shared job method to `riot-ingestion-v1.1.0` after live contract evidence exposed both obsolete assumptions.
- 2026-07-16: Complete the first owner-selected private Wave 1 refresh: 20 queue-420 matches, 200 participants, 17,004 timeline events, mastery and champion-role/matchup projections persisted behind opaque public IDs; retain production approval, managed infrastructure and operational hardening as separate gates.
- 2026-07-16: Replace short generic BullMQ retry timing for Riot jobs with a bounded distributed-budget-aware delay after a deliberate back-to-back refresh proved that the 120-second window could otherwise consume every attempt before reopening.
- 2026-07-16: Complete frontend FE-0 through FE-2 with nested page
  specifications, a replaceable `immersive-esports-v1` foundation, pinned
  static-asset policy, review-only brand gate, development-only Design Lab, and
  one locale-correct semantic shell shared by demo/local presentation but never
  by their data providers.
- 2026-07-16: Extend the production-forbidden local surface with pinned champion
  discovery plus schema-validated champion-role, matchup and specialist pages;
  reuse semantic presenters while retaining explicit local navigation, safe
  failure states and a hard no-fixture-fallback boundary.
- 2026-07-16: Advance local ingestion to `riot-ingestion-v1.2.0`, resolve a
  pinned Data Dragon version per normalized match from Riot's official catalog,
  and render localized profile/champion/item/rune assets plus real history,
  refresh and specialist-filter flows without changing the public activation
  gate.
- 2026-07-17: Keep match-detail focus explicit by carrying only an opaque
  SummonStats player ID from player/history/specialist rows; expose normalized
  creep score in match summaries and never infer the focus from the winning
  team or leak restricted Riot identity.
- 2026-07-17: Treat local champion roles as selectable query dimensions for
  every champion in the pinned Data Dragon catalog; resolve real aggregates by
  canonical slug and render an explicit insufficient-sample state when a valid
  combination has no observed cohort.
- 2026-07-17: When the local web configuration is valid, non-production and
  loopback-only, route the localized homepage explicitly to `/local/{locale}`
  so local Riot ID searches cannot be mistaken for the isolated demo fixture.
- 2026-07-17: Close the frontend-plan audit with granular page specifications,
  a canonical F/P/A/O/C/E closure matrix, the complete foundation inventory,
  localized P14 system routes, public player/matchup save actions, localized
  account values and disabled/ready account browser states derived from the
  exact same-origin BFF rather than application fixtures.

## Unexpected findings

- The local Git repository initially had no commit and no remote.
- A pre-existing untracked `graphics/logo.png` asset exists; its provenance and IP safety are unverified.
- Riot still advises League products to request region with Riot ID because active-shard discovery is not confirmed.
- Riot production-key review requires a working site or understandable prototype; GitHub source alone is insufficient.
- TypeScript 7 was newer than the current TypeScript ESLint peer range, so the workspace uses the newest compatible TypeScript 6 release.
- Next.js' current React lint plugin is compatible with ESLint 9 but not ESLint 10; the workspace pins the newest compatible ESLint 9 release.
- The current Riot Portal documentation confirms `Retry-After` and `X-Rate-Limit-Type`, but live method paths, DTOs, and observed budget-window headers still require capture from the official API reference before private ingestion code is enabled.
- BullMQ depends on `msgpackr`, whose optional `msgpackr-extract` package requests an install-time native build. The workspace explicitly denies that script and retains the JavaScript fallback.
- Adding the database package to a Next.js server route exposed a Turbopack ESM subpath-resolution difference that ordinary TypeScript checks did not catch. Exporting/importing the small platform module through an explicit package subpath restored the production build without duplicating routing constants.
- Connecting the previously isolated analysis package to the database made Turbopack traverse its TypeScript source; extension-qualified `.js` source imports that TypeScript/Vitest accepted then failed production resolution. Using bundler-native extensionless internal imports and explicitly transpiling `@summonstats/analysis` restored the Next.js build without duplicating score logic.
- Applying all ten migrations for each PGlite AI-repository integration case exceeded Vitest's default five-second hook limit on this workstation. The database package now uses an explicit 20-second integration timeout; this is local deterministic test accommodation, not managed PostgreSQL performance evidence.
- Rust/Cargo and native Tauri/MSVC build prerequisites are not installed on this workstation, and no Windows signing certificate or Riot live-feature review exists. M7 therefore ships only a browser-rendered review fixture and connection-free protocol core; it is not represented as a Tauri build or distributable companion.
- The current SUMMONER-V4 by-PUUID response no longer supplies the encrypted summoner ID assumed by the first normalizer, while LEAGUE-V4 provides a PUUID route; current ingestion no longer requires that legacy identifier.
- Live CHAMPION-MASTERY-V4 data included mastery level 14. Both the normalizer and PostgreSQL had an obsolete level-10 cap; migration `0012` and regression fixtures now accept non-negative integer levels without inventing an upper bound.
- A second 20-match refresh inside the same conservative 50-request/120-second Redis window exhausted five short retries before the window reset; the worker now derives retry delay from `RiotBudgetExceededError.retryAfterMs` instead of treating budget timing like a generic upstream failure.
- Riot's official Data Dragon version list currently mixes semantic CDN
  versions with legacy `lolpatch_*` labels. Resolution must filter the latter
  rather than rejecting the complete official response or treating a legacy
  label as a pinned asset version.
- A profile-linked match initially selected the first winning participant in
  the detail presenter, so a loss row could open a winner's KDA/build/runes.
  Match focus now follows the validated opaque player context, and direct match
  URLs without context use a deterministic neutral fallback.
- Real purchase paths can contain the same item more than once at the same
  timestamp; timestamp plus item ID is therefore not a unique React list key.
- Loading the complete Data Dragon roster while retaining role links from only
  the eight demo-curated champions made most local champion cards inert and
  blocked valid real aggregates such as Nami/support. Local directory and
  aggregate resolution now use the complete pinned catalog without claiming
  that every role has observed data.
- The polished localized homepage still mounted `DemoPlayerSearch` during a
  local Riot session, so an owner-entered Riot ID received the technically
  correct but confusing demo-fixture rejection. Local mode now selects the
  real-data entry point before rendering that search.

The local Riot/Data Dragon MVP closure on 2026-07-16 replayed the owner-selected
private player successfully, refreshed 20 queue-420 matches under
`riot-ingestion-v1.2.0`, and recorded a matching pinned Data Dragon version for
every match across four observed patch versions. The real profile, history and
match pages now display localized profile/champion/item/rune assets, purchase
paths and functional refresh/history/filter controls without fixture fallback.
Focused package validation, 93 data/worker tests, 30 web tests, the complete
18-package workspace test/typecheck graphs and the 37-page production build
passed; in-app browser review confirmed the real rendered profile and match
detail. This is local developer-key evidence only and does not satisfy the
production-key, managed-infrastructure or Riot approval gates.

The 2026-07-17 continuation added normalized CS to match summaries and preserved
the selected opaque player across match navigation. Live API/browser evidence
matched on a Nami loss with `2 / 10 / 24` and `46 CS`; the detail page rendered
that player's build/runes and returned to the correct profile. A duplicate-key
warning found in the real purchase path was also removed. This does not change
the loopback-only developer-key or public-release gates.

The same continuation removed the demo-roster ceiling from local champion and
matchup navigation. Browser evidence opened the real Nami/support cohort and
Nami-versus-Mel matchup, disclosed `LOCAL_OBSERVED`, patch and TR1 context, and
returned a localized insufficient-sample surface for a valid unobserved role.

## Recovery strategy

- Keep all database changes additive until a verified backfill and rollback path exists.
- Store source and parser versions so normalized data can be rebuilt during the raw-retention window.
- Pause only the affected regional/endpoint queue when Riot degrades or changes a contract.
- Disable derived surfaces through feature flags when source freshness, sample size, or policy status fails.
- Preserve DLQ payload references and replay through idempotent jobs after a fix.
- If Riot access terminates, stop ingestion and purge Riot game information as required by the API terms.

## Definition of done

The long-term product is done only when approved product areas operate on real supported data; policy and privacy gates are satisfied; algorithms are versioned, tested, and explainable; every displayed inference has evidence and confidence; all supported locales and responsive breakpoints pass quality checks; operational dashboards and recovery procedures are proven; and no required work or external approval remains undisclosed.
