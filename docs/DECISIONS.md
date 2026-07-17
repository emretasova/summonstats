# Decisions

Status: Architecture decision log

Last updated: 2026-07-16

Each accepted decision remains in force until a superseding record is approved. Implementation discoveries add records rather than silently diverging.

## D-001 — Public analytics first

- Decision: M1/M3 prioritize regional search, public profiles, ranked matches, champion/role intelligence, specialist discovery, and limited deterministic findings.
- Rationale: Demonstrates a clear Riot-reviewable user flow and delivers value before high-risk account/live features.
- Consequence: AI, personal scoring, subscriptions, and companion are deferred.
- Revisit: After M3 operational/product evidence.

## D-002 — Modular TypeScript monorepo

- Decision: pnpm/Turborepo with Next.js web, Fastify API, BullMQ worker, deferred Tauri companion, and shared domain packages.
- Rationale: Strong contracts/reuse with a small team, without microservice operations.
- Consequence: Package boundaries require dependency rules; deployables remain independently scalable.
- Revisit: Only when ownership/security/scaling evidence justifies extraction.

## D-003 — Fastify instead of NestJS

- Decision: Schema-first modular Fastify.
- Rationale: Lower ceremony and overhead while retaining validation, OpenAPI, plugins, and WebSocket support.
- Consequence: Architecture conventions must be explicitly enforced rather than supplied by Nest modules.
- Revisit: If team size/complexity makes framework-enforced structure materially beneficial.

## D-004 — PostgreSQL/Drizzle plus Redis/BullMQ

- Decision: PostgreSQL is durable system of record; Redis/BullMQ is required from real-data ingestion onward.
- Rationale: SQL-first normalized facts/projections and durable coordinated work/rate budgets.
- Consequence: Redis loss/rebuild and database migration runbooks are mandatory.
- Revisit: Drizzle only before broad migration investment; job system only with demonstrated incompatibility.

## D-005 — Managed startup deployment

- Decision: Vercel web, Railway API/worker/Redis, Supabase EU PostgreSQL/storage, Sentry, PostHog.
- Rationale: Low operational burden with portable containers and standard data services.
- Consequence: Multiple vendor accounts/data-processing reviews.
- Revisit: Cost, residency, availability, or portability review after M3.

## D-006 — PUUID-centered restricted identity

- Decision: PUUID anchors internal Riot identity; public APIs/URLs use opaque SummonStats IDs; current Riot ID only.
- Rationale: Riot identity guidance and privacy-safe stable references.
- Consequence: Mapping/encryption/deletion lineage required; no historical name directory.
- Revisit: On official Riot identity API change.

Official basis: [Riot League identity documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed**, revalidate before implementation and endpoint changes.

## D-007 — Platform plus Riot ID search

- Decision: Require platform, game name, and tag line.
- Rationale: Riot has not confirmed League active-shard lookup and recommends Region + Riot ID.
- Consequence: Search UX retains a region selector.
- Revisit: Quarterly and when Riot officially releases League active-shard support.

Official basis: [Riot migration FAQ](https://developer.riotgames.com/docs/summoner-name-to-riot-id-faq), verified 2026-07-14, classification **confirmed current guidance**.

## D-008 — Queue 420 only

- Decision: MVP ingests Ranked Solo/Duo only; custom and Arena are excluded.
- Rationale: Product focus, lower model contamination, and policy boundary.
- Consequence: Queue filtering is enforced at IDs, normalization, projections, and UI.
- Revisit: Only after explicit product/policy/data review.

## D-009 — Raw/normalized/projection separation

- Decision: Compressed raw source objects for 30 days, durable normalized facts, versioned recomputable projections.
- Rationale: Parser recovery, auditability, manageable cost, and method evolution.
- Consequence: Object lifecycle, lineage, and reprocessing jobs are required.
- Revisit: Quarterly storage/recovery measurements.

## D-010 — Specialist Score excludes rank/LP

- Decision: Score weights play rate 35%, adjusted win-rate percentile 25%, depth 20%, role consistency 10%, activity 10%; confidence separate.
- Rationale: Measures specialization and reduces alternative-skill-ladder risk.
- Consequence: Challenger advantage is official context/filter/tie-break, not hidden score weight.
- Revisit: Statistical and Riot review before any new method version.

Official boundary: [Riot League game policy](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed policy/risky product**, revalidate before publication/change/release.

## D-011 — Deterministic facts before AI

- Decision: AI explains schema-validated findings and never calculates facts/scores.
- Rationale: Auditability, multilingual fallback, hallucination control, and policy safety.
- Consequence: Analysis engine and localization must work without AI.
- Revisit: Never for fact authority; adapters/models may change.

## D-012 — No separate admin application

- Decision: Protected `/admin` routes live in the web app.
- Rationale: Avoid duplicated UI/auth/deployment in MVP.
- Consequence: Strict server authorization and bundle/navigation separation required.
- Revisit: When independent deployment/security/team ownership is demonstrated.

## D-013 — Auth separate from Riot ownership

- Decision: Auth.js application identity; RSO is a later evidence provider for ownership links.
- Rationale: No current RSO approval and no redesign when granted.
- Consequence: Saving/following public profiles is never ownership.
- Revisit: When Riot supplies approved RSO instructions.

## D-014 — No live enemy memory or overlay

- Decision: Companion is a separate window/second screen; excludes enemy location/recall memory and all cooldown tracking.
- Rationale: Fair-play and hidden-information risk.
- Consequence: Live v1 uses approved self/team state and three alternatives only.
- Revisit: Only after explicit documented Riot review; prohibited cooldown tracking remains excluded.

Official basis: [Riot League policy and live documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed policy / approval-sensitive live source**, revalidate before companion development/release.

## D-015 — English canonical, Turkish first-class

- Decision: English canonical SEO locale with browser-negotiated English/Turkish UI and full critical-flow parity.
- Rationale: International discovery plus launch-team/local audience needs.
- Consequence: ICU messages, bilingual E2E/a11y/visual QA, no hard-coded copy.
- Revisit: When adding locale waves.

## D-016 — Analytics store deferred

- Decision: Do not add ClickHouse/TimescaleDB initially.
- Rationale: PostgreSQL projections/partitioning are sufficient until measured otherwise.
- Consequence: Instrument query/rebuild/storage SLOs.
- Revisit: Two consecutive monthly SLO failures after PostgreSQL optimization.

## D-017 — Fail-closed M1 demo mode

- Decision: M1 exposes a single explicit `demo` data mode. Local fixtures are imported only behind that guard, every localized page displays a demo/Riot-disconnected banner, search resolves only to fictional profiles, and robots metadata remains `noindex`.
- Rationale: A production-key-reviewable prototype is useful before API approval, while an implicit fixture fallback would conceal outages and could misrepresent fictional data as Riot data.
- Consequence: Any unimplemented data mode terminates with a configuration error. M2 must introduce a separate Riot-backed provider and error states before real-data staging.
- Revisit: During M2 provider-boundary implementation and again before any public deployment using Riot data.

## D-018 — Credential-free M2 API boundary

- Decision: Start M2 with TypeBox-authored public JSON schemas, generated Fastify OpenAPI, exhaustive platform/cluster configuration, and pure Riot HTTP coordination primitives. The default player-resolution queue returns `503 real_data_unavailable`; no live endpoint path or credential handling is implemented yet.
- Rationale: This proves the expensive public contract and routing boundaries without inventing Riot DTOs, hiding fixture fallback, or making credentials a prerequisite for deterministic tests.
- Consequence: OpenAPI client generation, Redis budget windows, endpoint adapters, database persistence, and workers remain explicit M2 work. A test may inject a fake queue, but production startup cannot select it.
- Revisit: When exact official method/path/DTO references are captured for private staging, and again before the first Riot credential is configured.

Official basis: [Riot League routing documentation](https://developer.riotgames.com/docs/lol), [Riot ID migration FAQ](https://developer.riotgames.com/docs/summoner-name-to-riot-id-faq), and [Riot Developer Portal rate-limit/key guidance](https://developer.riotgames.com/docs/portal), reverified 2026-07-15, classification **confirmed routing/current identity guidance/confirmed key and 429 behavior**, revalidate before live adapter implementation, credential configuration, platform enablement, or release.

## D-019 — Separate M3 preparation from public activation

- Decision: M3 public contracts, generated clients, fail-closed providers, and user-state handling may be implemented before production approval. Riot-backed provider selection, public refresh, discovery, and crawler execution remain impossible until an explicit server-side release gate is satisfied.
- Rationale: A working reviewable product flow is needed for approval, while treating implementation progress as permission to serve Riot data would violate the key boundary and conceal external readiness.
- Consequence: M3 may be “preparation in progress” while its release remains blocked. Demo and real providers never share an automatic fallback, and a missing server-only API origin is a configuration error.
- Revisit: When the owner supplies the Riot product registration record and approved production key, then before each material feature release.

Official basis: [Riot Developer Portal key guidance](https://developer.riotgames.com/docs/portal) and [Riot General Policies](https://developer.riotgames.com/policies/general), reverified 2026-07-15, classification **confirmed public-key gate / confirmed product registration and audit requirement**, revalidate before production-key application changes, public alpha/beta, enabling any new Riot-backed feature, or release.

## D-020 — Additive code-first database and connection-free worker foundation

- Decision: Use Drizzle schema files as the physical source of truth, commit generated additive PostgreSQL migrations, and apply the same migration in ephemeral integration tests. Worker queue identity, retry, duplicate-delivery, safe-error, and DLQ behavior are pure/testable before any Redis or database service is configured.
- Rationale: Identity and deletion invariants need durable database constraints, while external infrastructure must not be required to test deterministic policy or accidentally activate ingestion.
- Consequence: Importing `@summonstats/database` or `@summonstats/worker` creates no network connection. Runtime factories require explicit server-only URLs; current schemas and policies do not imply that encryption, repositories, processors, rate budgets, or replay are finished.
- Revisit: Before the first managed PostgreSQL/Redis environment, before destructive migration design, and after the first restore/worker-restart drill.

Implementation basis: [Drizzle migration guidance](https://orm.drizzle.team/docs/migrations), [Drizzle PGlite guidance](https://orm.drizzle.team/docs/connect-pglite), [BullMQ deduplication](https://docs.bullmq.io/guide/jobs/deduplication), and [BullMQ retry guidance](https://docs.bullmq.io/guide/retrying-failing-jobs), verified 2026-07-15. These are implementation references rather than Riot policy; revalidate on dependency upgrades or migration/queue behavior changes.

## D-021 — Deny the optional BullMQ native accelerator build

- Decision: Pin the BullMQ-compatible direct `ioredis` version and set the optional `msgpackr-extract` install script to denied in pnpm's build allowlist.
- Rationale: BullMQ's dependency graph can use the JavaScript fallback, and an unneeded native install script should not expand the supply-chain execution surface.
- Consequence: Queue serialization may forgo optional native acceleration; performance must be measured before reconsidering. Frozen-lockfile installation remains part of CI.
- Revisit: On BullMQ/msgpackr upgrades or measured serialization bottlenecks, with a fresh package provenance/security review.

## D-022 — Email-only M4 preparation with a physical RSO gate

- Decision: Prepare Auth.js database-backed email magic links behind `AUTH_MODE=disabled` by default, keep application authentication separate from Riot ownership, and reject every OAuth account provider in the current database migration. Publish only an explicit `disabled_pending_riot_approval` ownership capability until a separately approved RSO implementation changes code, schema, and security evidence.
- Rationale: Application preferences, saved content, privacy operations, and administrative identity do not require a Riot ownership claim. A configuration flag alone would be too weak a control for an approval-gated identity provider.
- Consequence: Enabling email sign-in still requires managed PostgreSQL and transactional-email configuration plus session/authz integration tests. Adding RSO cannot be accomplished by setting an environment variable; it requires an additive migration, encrypted provider adapter, approved client instructions, link/unlink/revoke race tests, updated ownership copy, and a recorded security/compliance review.
- Revisit: On every Auth.js/Drizzle adapter upgrade, before enabling email authentication, when Riot grants production/RSO access, and before any ownership claim or release.

Implementation references: [Auth.js Next.js installation](https://authjs.dev/getting-started/installation?framework=Next.js), [Auth.js email authentication](https://authjs.dev/getting-started/authentication/email), and [Auth.js Drizzle adapter](https://authjs.dev/getting-started/adapters/drizzle), verified 2026-07-15, classification **current implementation documentation**, revalidate on dependency upgrade or auth activation. Official gate: [Riot FAQs](https://developer.riotgames.com/docs/faqs) and [Riot League documentation](https://developer.riotgames.com/docs/lol), reverified 2026-07-15, classification **confirmed RSO approval gate**, revalidate when access is granted, before provider implementation, before ownership wording, and before release.

## D-023 — Revocable database sessions and an explicit account BFF boundary

- Decision: The account API remains disabled unless `ACCOUNT_DATA_MODE=database`. In database mode it resolves one allowlisted Auth.js database-session cookie directly against active/unexpired PostgreSQL state, rejects bearer or ambiguous credentials on web-account routes, and requires exact configured-origin evidence for mutations. The separately deployed Next.js application acts as the BFF and forwards its host-only session cookie over HTTPS.
- Rationale: Revocation and deletion must take effect immediately without introducing a second long-lived token format. Keeping account mode independent from email mode, Riot data mode, and RSO prevents one configuration change from activating unrelated trust boundaries.
- Consequence: Public browsers do not query the database and do not need a cross-subdomain cookie. The BFF/logout boundary is implemented locally; managed CORS/proxy behavior, distributed budgets, CSRF/browser tests, PostgreSQL pooling, and sanitized observability remain deployment requirements. A future companion uses a separate device-bound namespace and cannot reuse this cookie boundary.
- Revisit: Before enabling managed database mode, on Auth.js cookie/session changes, before adding another client type, and after security/load testing.

Implementation references: [Auth.js session protection](https://authjs.dev/getting-started/session-management/protecting) and [Auth.js Drizzle adapter](https://authjs.dev/getting-started/adapters/drizzle), verified 2026-07-15, classification **current implementation documentation**, revalidate on Auth.js/adapter upgrades and before account activation. Riot ownership remains governed by the separate approval gate recorded in D-022.

## D-024 — Exact, independently gated account BFF

- Decision: The Next.js account BFF defaults to `ACCOUNT_BFF_MODE=disabled`, requires complete email-auth readiness plus a clean API origin, and proxies only an exact account method/path matrix. It forwards exactly one allowlisted Auth.js session cookie and the minimum required headers, preserves canonical origin evidence for mutations, accepts bounded JSON only, and returns no-store sanitized errors. The bilingual account UI displays disabled/misconfigured states and never substitutes private fixtures.
- Rationale: The browser needs a same-origin account boundary while web and API deploy separately, but a general reverse proxy or automatic demo fallback would expand credential exposure and make authorization failures ambiguous.
- Consequence: Adding an account operation requires an explicit BFF allowlist and test update. Enabling the BFF alone cannot activate email, API account data, RSO, privacy processors, or Riot-backed public data. Managed HTTPS session/CSRF/load/observability evidence remains a release gate.
- Revisit: Before account activation, when adding an account endpoint or client type, on Auth.js cookie changes, after deployment topology changes, and after security/load testing.

Implementation references: [Auth.js session protection](https://authjs.dev/getting-started/session-management/protecting) and [Next.js route handlers](https://nextjs.org/docs/app/getting-started/route-handlers), verified 2026-07-15, classification **current implementation documentation**, revalidate on framework/auth upgrades and before account activation. Riot ownership remains governed by the separate approval gate recorded in D-022.

## D-025 — Distributed account budgets fail closed; logout stays available

- Decision: Budgeted account mutations consume a hashed-subject 60-per-minute global window plus an operation-specific window through an injected atomic-store contract. Missing/error store state returns `503`, exhausted state returns `429` with `Retry-After`, and no process-local adapter is a production fallback. Current-session logout is exempt and deletes only the authenticated user's exact session token; the BFF expires only the matching host cookie after success.
- Rationale: Multi-replica account abuse controls require coordinated atomic state, while a Redis incident must not prevent a user from terminating current access. Hashing the subject keeps raw user IDs and session material out of store keys.
- Consequence: Database account mode can serve authenticated reads and logout without enabling budgeted mutations. Explicit Redis mode supplies the atomic store, but managed Redis concurrency/restart/load evidence and sanitized telemetry remain activation gates. Adding an operation requires an explicit budget policy, API response schemas, tests, and BFF/UI handling.
- Revisit: After the first managed load/failure drill, when abuse evidence justifies policy tuning, before adding client types, and before account activation.

## D-026 — Explicit lazy Redis adapter with one atomic operation per window

- Decision: `ACCOUNT_RATE_LIMIT_MODE` defaults to `disabled`; `redis` is valid only with database account mode and requires a validated `REDIS_URL`. The adapter creates no connection on import, connects before the API listens, requires TLS for remote production endpoints, and closes with the API runtime. Each namespaced hashed fixed window is read, admitted/incremented, and assigned/preserves expiry inside one Lua `EVAL`; store keys, policy inputs, and returned tuples are strictly validated.
- Rationale: Multi-replica limits must not use a read-then-write race or silently fall back to process memory. Explicit selection keeps account data, mutation budgets, and unrelated runtimes independently gated, while readiness-before-listen prevents a nominally healthy API from accepting mutations with an unavailable configured dependency.
- Consequence: The global and operation-specific windows are two ordered atomic calls, not a cross-key transaction. If the operation window denies a request after the global window admitted it, the global count is conservatively consumed. Adapter unit/lifecycle tests do not replace real managed Redis concurrency, restart, outage, load, expiry, and telemetry evidence; those remain activation gates.
- Revisit: After managed Redis validation, when Redis topology or ioredis changes, if observed contention justifies a multi-key script, when budget policy changes, and before account activation.

## D-027 — Real-Redis evidence cannot silently skip; budget telemetry is identifier-free

- Decision: Keep real Redis tests outside the default deterministic unit suite and require `TEST_REDIS_URL` for `pnpm test:redis`; missing configuration fails the command. Tests use random namespaced keys with five-second-or-shorter expiry and never flush the database. Budget enforcement publishes a versioned provider-independent diagnostics event containing only operation, scope, outcome, and optional bounded retry seconds; recorder failure is isolated from enforcement.
- Rationale: A skipped integration test can be misread as real distributed evidence, while reusing or flushing an arbitrary Redis database risks unrelated state. Telemetry needs enough dimensions for availability/exhaustion dashboards without creating a user activity or identifier trail, and observability failure must not weaken or block authorization behavior.
- Consequence: Local unit tests prove event schema/isolation and the integration harness itself, but they do not prove managed topology behavior. Account activation still requires an isolated endpoint run, server restart/failover and multi-replica load evidence, plus a reviewed diagnostics subscriber/exporter and alerts. No event includes user ID, its hash, Redis key/URL, session, request, or raw error.
- Revisit: When the managed Redis environment exists, before connecting a telemetry provider, after topology/metrics changes, when retention or privacy requirements change, and before account activation.

## D-028 — Privacy completion is fenced by a hashed, expiring database lease

- Decision: Persist privacy-job availability, lease expiry, bounded attempts, and only a domain-separated SHA-256 hash of a random claim token in `job_run`. Claim returns the raw opaque token once; every completion or failure transition conditionally requires its hash and an unexpired lease. Expired running work may be reclaimed with a new token and incremented attempt. Retryable failures persist a bounded exponential next-availability time; only the final attempt atomically dead-letters the job and fails the privacy request. The worker composes this repository with separate export-builder and purge ports, with no live processor registration.
- Rationale: A status-only `running` flag cannot recover crashes safely and allows a stale worker to commit after replacement. Raw lease-token persistence would turn the database into a replay source. Transactional fencing keeps request, job, retry, completion, and DLQ evidence aligned while leaving external storage and destructive purge implementations independently reviewable.
- Consequence: Export/deletion completion cannot be recorded before its external port returns, and external error messages are reduced to a fixed safe code plus error-class fingerprint. Deletion adapters must retain a minimized tombstoned user/request lineage so completion does not cascade away the only evidence. Long-running effects will require a reviewed heartbeat or a safely bounded lease. This repository and fake-port evidence do not activate dispatch, storage, purge, suppression/rebuild, replay, or user download.
- Revisit: Before registering the BullMQ processor/dispatcher, when choosing object storage and deletion adapters, after crash/failover/restore drills, if work can approach the 900-second lease maximum, before DLQ replay, and before account activation.

## D-029 — Privacy outbox dispatch is separately fenced and uses one prepared BullMQ identity

- Decision: Keep PostgreSQL-to-BullMQ publication state separate from execution state. Dispatch has its own bounded attempts, availability, expiring token hash, safe failure evidence, and durable receipt. Publish the existing 64-character database idempotency key as the fixed `ss-{idempotencyKey}` BullMQ job/deduplication ID. If a consumer receives the job before publisher acknowledgement, it may start only by presenting that delivery ID during the active dispatch lease; its execution claim atomically records the receipt and clears the dispatch lease. A later acknowledgement of the same job ID is idempotent.
- Rationale: PostgreSQL and Redis cannot share an atomic commit. Publishing before database acknowledgement can duplicate after a crash, while acknowledging before publish can lose the job. A fixed queue identity makes republish safe, separate leases prevent dispatch attempts from consuming execution attempts, and delivery-proven early acknowledgement closes the consumer race without trusting request ID alone.
- Consequence: Publisher failures use a separate bounded retry/DLQ path and store only a fixed safe code plus error-class fingerprint. Post-publish acknowledgement failures remain visible and are recovered by the fixed job ID rather than rewritten as publication failures. BullMQ payloads must carry opaque request ID, prepared idempotency key, and method version; they never carry user ID, email, or lease token. The repository and batch function still do not activate Redis or a loop/processor.
- Revisit: Before live runtime registration, after managed Redis duplicate-delivery and publish/ack crash tests, if queue topology or BullMQ deduplication semantics change, before DLQ replay, and before account activation.

## D-030 — Account exports are server-decrypted authenticated envelopes

- Decision: Serialize only the explicit versioned owner snapshot (`account-export-v2` after M5), gzip it, then encrypt with AES-256-GCM. Authenticate the opaque request ID, expiry, and key version as AAD; record ciphertext byte length and plaintext SHA-256 in PostgreSQL; store only ciphertext in a private Supabase bucket. Downloads remain session-owner API/BFF responses rather than public or browser-signed storage URLs. Keep a versioned server-only keyring so rotation does not invalidate live 24-hour artifacts. The cryptographic envelope remains v1 independently of the plaintext export schema.
- Rationale: Storage encryption alone does not prove object integrity, ownership, or expiry. Application-layer authenticated encryption keeps service/bucket exposure from revealing export content, while API authorization and fixed metadata make tampering and cross-user access fail closed.
- Consequence: Worker and API need the same reviewed keyring, and an unavailable prior key makes that version unavailable rather than falling back. Cleanup deletes the object before clearing the database reference; account purge deletes all export objects before its transaction. Managed lifecycle, key-rotation, storage-outage, and restore drills remain activation evidence.
- Revisit: Before live storage activation, on cryptographic/runtime changes, key-provider migration, retention-policy changes, or export schema changes.

## D-031 — Deletion suppression precedes purge and replay requires database authorization

- Decision: For verified owned/Riot deletion, derive a domain-separated suppression token from the restricted lookup hash before deleting direct Riot identity facts. Keep one opaque deletion request per subject and leave rebuild-required cases incomplete until successful versioned rebuild evidence exists. Scrub application accounts while retaining only minimized request/audit lineage. Expose DLQ replay by opaque ID only; require active session, exact origin, distributed budget, and an active database `admin` grant, then create a new job and immutable fixed-reason audit record.
- Rationale: Deleting first permits rediscovery, and treating queued rebuild as completed hides stale projections. UI-only admin checks or direct job reset would allow unauthorized/unaudited recovery and corrupt original failure evidence.
- Consequence: Ingestion must consult suppression before persistence. Rebuild processors complete deletion through the repository after their durable job succeeds. Replay never mutates/reuses the terminal job and never returns its internal replacement ID. Managed backup restore must reapply tombstones before any ingestion resumes.
- Revisit: Before real Riot ingestion, RSO activation, adding normalized match/aggregate tables, managed restore drills, admin UI work, or changes to deletion/replay policy.

## D-032 — M5 statistics begin as a disconnected suppression-first domain core

Status: initial sequencing decision; the later integration boundary is defined by D-033.

- Decision: Implement M5 calculations first as a pure `@summonstats/analysis` package with immutable method versions and an explicit observable-metric registry. Benchmark comparison requires 500 effective observations by default, chooses a recorded three-level fallback, and uses 5th/95th percentile winsorized midranks while retaining the raw value. Experimental Performance Score is fixed to private, has no direct match-result component, requires two eligible metrics per category and at least four categories, and suppresses when missing base weight exceeds 30%. Repeated patterns, trends, goals, and weekly summaries return structured evidence without AI prose.
- Rationale: Normalized match facts, production cohorts, verified ownership, and private-score persistence do not exist yet. A connection-free core makes formula behavior reviewable and testable without inventing fixtures on production paths, persisting orphan private data, or allowing page/API code to calculate scores. A closed metric registry prevents caller-controlled category assignment and makes prohibited or alternative-ladder inputs physically absent.
- Consequence: Passing local golden/property tests is implementation evidence, not calibration or permission to expose a score. The package has no API, database, worker, or UI import. Before enablement, M2 must supply versioned normalized facts, persistence must join M4 export/purge/suppression lineage, owner authorization must be proven, and Monte Carlo calibration, patch-transition backtests, correlation/sensitivity review, human statistical review, and bilingual private UX/a11y evidence must pass.
- Revisit: When normalized fact schemas land, before adding benchmark/score persistence, on any metric/weight/gate/version change, after the first calibration and backtest report, before a feature flag or private API/UI surface, and before every release containing personal analysis.

## D-033 — M5 local integration is owner-only, projection-based, and activation-gated

- Decision: Persist benchmarks, private reports/findings/scores, goals, and weekly summaries as versioned projections in migration `0008`. The analytics worker may invoke only pure deterministic calculation/rule modules and an idempotent repository. Every private read/write rechecks an active, unrevoked `owned` link with `rso` evidence; email login or a saved player is insufficient. Expose analysis only through authenticated `no-store` account routes, an exact BFF matrix, and a bilingual private panel. Include every M5 row in `account-export-v2` and purge. Keep score activation off until approved RSO, normalized facts, representative cohorts, independent statistics/backtests/human review, and deployed a11y evidence pass.
- Rationale: Calculation purity does not by itself protect private data or prevent an experimental score from becoming an unofficial public ladder. Central ownership checks, opaque contracts, projection versioning, suppression, and complete privacy lineage make retries/rebuilds/review possible while preserving the approval gate.
- Consequence: The UI shows an explicit ownership/benchmark gate and never uses fixtures for private analysis. Goal achievement is server-calculated, score visibility is not caller-controlled, duplicate source windows are harmless, and synthetic calibration cannot be cited as production validity. RSO and real-data absence prevent live M5 use without weakening local implementation completeness.
- Revisit: On RSO approval/integration, normalized-fact schema changes, any score/rule/threshold version change, first representative calibration/backtest report, public-sharing proposal, retention/export changes, or release activation.

## D-034 — M6 AI is a grounded private projection with a default-off provider

- Decision: Accept only server-selected, confidence-qualified structured findings/evidence/limitations and allowlisted actions in the canonical AI request; never accept arbitrary prompt, identity, credential, raw Riot DTO, or client-computed fact/output/cost fields. Require exact structured response references and deterministic bilingual fallback. Persist explanation state as an owner-only versioned projection in migration `0009`, claim it through hashed expiring lease fencing, and expose only an authenticated asynchronous API/BFF/UI. Keep provider runtime disabled by default; enabled modes require explicit rollout plus injected durable cache/budget ports, and HTTP additionally requires one reviewed HTTPS endpoint and provider data-control acknowledgement. Extend owner export to `account-export-v3` and purge/cancel every explanation row/job.
- Rationale: AI prose is useful only when the deterministic evidence remains authoritative. A closed schema and grounding validator prevent the model from becoming a fact calculator or accepting prompt injection; centralized budgets/cache/provider policy contain privacy, cost, and availability risk; ownership and deletion lineage prevent a private coaching projection from becoming an unaudited public profile.
- Consequence: Provider failure, timeout, unsafe/invalid output, cost denial, or missing activation dependency returns deterministic localized fallback rather than looser parsing. No external generation can be activated by credentials alone. Local golden/red-team tests prove implementation behavior, not provider privacy, model quality, Riot approval, or deployed accessibility. Live rollout still requires approved RSO-backed inputs, normalized findings, current product audit, provider legal/privacy/no-retention review, managed adapters, real English/Turkish evaluation, and kill-switch evidence.
- Revisit: On any request/response/prompt/provider-policy version change, provider/model/endpoint/retention change, new output class or client field, RSO activation, export/retention change, real-provider evaluation, Riot product-audit feedback, or release activation.

Official policy basis: [Riot League documentation](https://developer.riotgames.com/docs/lol) and [Riot general policy](https://developer.riotgames.com/policies/general), reverified 2026-07-16, classification **confirmed policy boundary**, revalidate before AI activation, every new output class/model/provider, product-audit change, and release.

## D-035 — M7 is a review artifact before it is a native product

- Decision: Implement only a connection-free companion domain core and a bilingual, fixture-only browser review surface before Riot approves the exact feature inventory. Normalize a closed subset of game time/mode/map and the active player's own level, gold, health, and resource state; discard identity, abilities, cooldowns, enemy state, and unknown fields. Keep Game Client access, relay, pairing persistence, Tauri, signing, updates, and distribution physically absent. The public capability contract is a literal `disabled_pending_riot_review`, not a runtime feature flag.
- Rationale: Riot requires products and material feature changes to be registered and audited, documents the local Game Client and Live Client Data interfaces, explicitly does not support the League Client API, and disallows tools that reveal previously unknown information or remove player decision-making. A rendered review artifact can make the proposed boundary concrete without turning planning progress into live access or a distributable tool.
- Consequence: The core can prove field minimization, polling cadence, expiry, prohibited-concept rejection, alternative generation, relay minimization, and pairing-token invariants, but it cannot connect to League. Native work requires exact Riot feedback, Rust/MSVC/Tauri prerequisites, certificate handling, credential storage, managed relay/device persistence, Windows security tests, a signing certificate, and a separate activation decision.
- Revisit: When Riot responds to the submitted endpoint/field/manual-input/output inventory; before adding any local HTTPS call, native capability, relay/device state, overlay, signed artifact, or distribution channel; after Vanguard or Live Client documentation changes; and before every companion release.

Official basis: [Riot League and Live Client Data documentation](https://developer.riotgames.com/docs/lol) and [Riot general policy](https://developer.riotgames.com/policies/general), reverified 2026-07-16, classification **documented local interface / approval-sensitive product feature / confirmed game-integrity boundary**, revalidate on each trigger above.

## D-036 — M8 evaluators never activate regions, claims, commerce, or storage

- Decision: Model all 16 supported League platforms and their regional clusters as explicit disabled Wave 1/2/3 catalogue entries. Pure evaluators may report missing activation evidence but cannot mutate configuration. Keep the meaningful free tier defined while paid access remains disabled; require approved or acknowledged product status, audited transformative value, billing/legal controls, and an explicit release decision before commerce. Verified profiles remain a manual, consented, reviewer-controlled proposal with automated real-world identity matching disabled. PostgreSQL remains the analytics store unless the latest two consecutive optimized monthly reviews both miss the recorded SLO; the evaluator never selects or provisions another vendor.
- Rationale: Regional rollout changes Riot traffic and operational/privacy obligations; named real-world claims create impersonation and privacy risk; monetization is conditioned on product status, free value, and transformative content; and an early analytics-store migration would add cost and deletion lineage before measurements justify it. Evidence-only gates preserve the expensive boundaries without pretending external approval or operational readiness exists.
- Consequence: `/v1/system/expansion-capabilities` is public review metadata with literal disabled states. There is no activation environment variable, crawler expansion, verification evidence intake, checkout, webhook, entitlement, price, or alternate-store adapter. Each future activation requires a separate reviewed code/config change, operational proof, privacy/export/deletion integration, and rollback record.
- Revisit: Before enabling any platform or discovery job; after production-key budget or routing changes; before collecting verification evidence or publishing a verified claim; before pricing, advertising, payment, or entitlement work; after each optimized monthly PostgreSQL review; and before every material product-registration update or release.

Official basis: [Riot general policy](https://developer.riotgames.com/policies/general), [Riot League routing documentation](https://developer.riotgames.com/docs/lol), and [Riot API terms](https://developer.riotgames.com/terms), reverified 2026-07-16, classification **confirmed registration/monetization requirements / documented routing / confirmed deletion and termination obligations**, revalidate on each trigger above.

## D-037 — Developer-key ingestion is a production-forbidden loopback mode

- Decision: Use the same schema-first Riot client, normalized persistence and public contracts planned for production, but activate them locally only through `RIOT_DATA_MODE=local_development`. Reject that mode in production, force API/Redis loopback, keep the key in the worker, isolate raw files below an ignored root and expose a separate `/local/{locale}` UI with no fixture fallback.
- Rationale: This permits real private validation before production approval without allowing a development key to serve a public alpha/beta or weakening the existing demo boundary.
- Consequence: A later production release reuses endpoint, normalization, aggregation and read contracts, but still needs an approved production key, managed object storage/KMS/Redis/PostgreSQL, monitoring and an explicit production runtime selector. Changing the key alone does not bypass those release gates.
- Revisit: Before each developer-key run, when adding a public/staging selector, after Riot key guidance changes, and before any deployment.

Official basis: [Riot Developer Portal key guidance](https://developer.riotgames.com/docs/portal), reverified 2026-07-16, classification **confirmed key-tier/public-release gate**, revalidate on each trigger above.

## D-038 — Restricted Riot identity uses encrypted values plus stable keyed lookup

- Decision: Encrypt PUUID and Riot match ID with domain-separated AES-256-GCM envelopes and store a separate domain-separated HMAC-SHA256 lookup. Nullable platform-summoner ciphertext columns remain legacy-only and are not populated by the current PUUID route. Public contracts expose only opaque SummonStats IDs. The local parser accepts one active key version; managed rotation must inject a multi-version KMS keyring before production.
- Rationale: Deterministic ciphertext would leak equality, plaintext storage is unacceptable, and unkeyed hashes of identifiers are insufficient. Separating authenticated encryption from stable keyed lookup preserves rotation and relational access boundaries.
- Consequence: Losing the HMAC key breaks lookup continuity; losing encryption versions prevents decrypt. Keys require independent backup, rotation ownership and never enter browser/log/source control.
- Revisit: Before managed staging, every key rotation/KMS change, and during deletion/restore drills.

## D-039 — Public analytics are recomputable normalized projections

- Decision: Store bounded raw source for 30 days, normalize queue `420` identity/profile/rank/mastery/match/timeline/item facts, and rebuild versioned champion-role, approximate lane-role matchup and eligibility-gated Specialist Score projections. Public reads disclose samples/methods/limitations; missing aggregates return not-found rather than invented values.
- Rationale: Raw payloads are repair inputs, normalized facts support deletion and audit, and derived methods will change. Projection versioning prevents facts, methodology and presentation from collapsing into one irreversible table.
- Consequence: Matchup paths remain descriptive and withheld when per-path stratified outcome evidence is absent. Specialist projections require Master+, recency and sample eligibility and remain a specialization measure, never MMR.
- Revisit: After the first representative local run, before public findings/boards, after methodology review, and on schema/source changes.

## D-040 — Next.js uses an explicit Webpack source-package resolution boundary

- Decision: Run the web application's development and production commands with Next.js Webpack and map relative `.js` requests to TypeScript source before JavaScript. Keep the workspace packages source-first and preserve their ESM/NodeNext-compatible specifiers.
- Rationale: The current Turbopack build cannot resolve extension-qualified workspace source imports when server routes traverse shared contracts and database packages. TypeScript, Vitest, Vite and the Node `tsx` runtimes already accept the same source graph, so one explicit web bundler boundary avoids duplicating contracts or changing server package semantics.
- Consequence: `pnpm dev:riot-local`, the standard web development command and `pnpm build` all exercise the same Webpack resolution. A Next.js upgrade does not silently switch the project back to Turbopack; that requires an explicit tested decision.
- Revisit: On each Next.js major/minor bundler upgrade, after packages emit compiled artifacts instead of exporting source, or when Turbopack proves the full contracts/database graph in build and browser tests.

## D-041 — Current Riot ingestion is PUUID-only and mastery levels are not capped at 10

- Decision: Use SUMMONER-V4 by PUUID for profile metadata, LEAGUE-V4 entries by PUUID for current rank, and CHAMPION-MASTERY-V4 by PUUID without requiring a platform summoner ID. Accept any non-negative safe-integer mastery level and enforce the same rule in PostgreSQL migration `0012`. Advance the shared ingestion method to `riot-ingestion-v1.1.0` so fixed jobs do not collide with deduplication identities from the prior contract.
- Rationale: The first owner-selected live response contained no encrypted summoner ID, the current League endpoint succeeded by PUUID, and live mastery data included level 14. The former DTO and database assumptions rejected supported current data.
- Consequence: Platform summoner ciphertext/key-version columns stay nullable for migration compatibility but receive no new values. Routing tests pin the PUUID paths; normalizer/database tests include mastery level 14; public identity remains opaque.
- Revisit: Before every private/public release, when Riot changes SUMMONER-V4, LEAGUE-V4 or CHAMPION-MASTERY-V4 documentation, when a live contract test detects DTO drift, or before removing the nullable legacy columns.

Official basis: [SUMMONER-V4 by PUUID](https://developer.riotgames.com/apis#summoner-v4/GET_getByPUUID), [LEAGUE-V4 entries by PUUID](https://developer.riotgames.com/apis#league-v4/GET_getLeagueEntriesByPUUID), [CHAMPION-MASTERY-V4](https://developer.riotgames.com/apis#champion-mastery-v4/GET_getAllChampionMasteries), and [Riot League documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-16, classification **confirmed endpoint availability / observed current live DTO compatibility**, revalidate on each trigger above.

## D-042 — Distributed Riot budget exhaustion uses window-aware BullMQ backoff

- Decision: Queue local Riot jobs with the custom `riot-aware` backoff strategy. When the worker receives `RiotBudgetExceededError`, delay the next normal retry until the Redis budget window's bounded `retryAfterMs` plus 250 ms; retain capped exponential backoff for other retryable failures.
- Rationale: A successful 20-match refresh can consume most of the conservative 50-request/120-second local window. A second refresh previously spent all five BullMQ attempts at 1/2/4/8-second intervals before that window reopened, creating a false terminal DLQ outcome.
- Consequence: Budget exhaustion still records a safe failed durable attempt, but its next retry occurs when useful instead of rapidly burning the remaining attempt budget. Unit tests pin budget-aware and fallback delays. Identifier-free queue-lag/backoff telemetry remains an M2/M3 hardening item.
- Revisit: When Riot-approved response headers change configured windows, BullMQ is upgraded, worker attempts/backoff policy changes, or managed multi-worker load evidence is collected.

Implementation basis: [BullMQ retry/backoff guide](https://docs.bullmq.io/guide/retrying-failing-jobs) and [BullMQ 5.80 Worker options](https://api.docs.bullmq.io/interfaces/v5.WorkerOptions.html), verified 2026-07-16, classification **confirmed dependency behavior**, revalidate on each trigger above.

## D-043 — Frontend presentation is profile-driven and data modes never fall back

- Decision: Keep routes, providers, typed view models, locale contracts,
  telemetry, security, and domain calculations outside replaceable visual
  profiles. Activate only `immersive-esports-v1`; permit preview profiles only
  in a development Design Lab that is a production 404. Use semantic CSS
  tokens, stable primitives, component/layout recipes, and a compatibility
  layer for incremental migration. Share the semantic shell across demo and
  local surfaces while retaining explicit provider factories and disclosures.
  Treat the owner logo and landing video as `review_only`; reject a public
  production activation while the active art direction references them.
- Rationale: A one-shot rewrite of the legacy stylesheet and route JSX would
  create broad regression risk, while mixing demo/local data would create a
  prohibited fixture fallback. A profile/recipe seam allows visual replacement
  without changing Riot, authentication, privacy, or statistical behavior.
  Review-only media can support local design review without silently becoming a
  rights or Riot-approval claim.
- Consequence: FE-1 retains legacy route selectors; FE-2 changes only document
  and shell composition. EN/TR are now separate root-layout documents with
  correct server-rendered `lang`, and URL paths remain unchanged. Public
  production requires approved media or a reviewed art-direction replacement.
  The landing source is never served at its original 33.8 MB size.
- Revisit: On every design-profile activation, asset-rights status change,
  provider/data-mode addition, Next.js root-layout change, compatibility-layer
  removal, public production build, or FE-8 closure.

## D-044 — Frontend closure removes compatibility code and keeps missing contracts visible

- Decision: Complete FE-3 through FE-8 on the active
  `immersive-esports-v1` profile, remove the legacy stylesheet, legacy route
  components, monolithic account dashboard and unused Tailwind pipeline, and
  keep production routes on typed provider → view-model → semantic-presenter
  boundaries. Missing mastery, full-timeline, build/rune, specialist-breakdown
  and admin contracts render explicit capability gates or no route; frontend
  code never derives substitute facts. Serve the review-only landing poster but
  never the unoptimized 33.8 MB video source. Keep telemetry typed,
  identifier-free, provider-independent and no-op by default.
- Rationale: The semantic route migration is now broad enough that retaining a
  second styling/component system increases drift and bundle risk. Inventing
  data or exposing an unauthorized admin shell would weaken schema-first and
  fail-closed boundaries. Poster-only atmosphere preserves the reviewed layout
  without shipping an oversized or unreviewed media asset.
- Consequence: P01-P14, A01-A10 and C01 share stable presentation contracts;
  demo/local providers remain isolated, account calls retain the exact BFF, and
  the production route table contains neither Design Lab nor admin routes. C02,
  admin operations, real public data and rights-sensitive media activation stay
  external-gated. A future visual profile changes recipes/tokens rather than
  loaders, contracts, security or statistics.
- Revisit: When adding an admin read/authz contract, activating a public data
  provider, approving/replacing brand media, adding a telemetry adapter,
  changing the active design profile, or introducing any currently gated data
  section.

## D-045 — Local semantic analytics reuse presenters, never providers

- Decision: Add champion directory/role, matchup finder/detail and specialist
  board/profile routes below `/local/{locale}`. Map validated API contracts to
  the existing semantic page view models on the server, parameterize links with
  a local base path, and reuse presentation components only after that mapping.
  Keep local fetches `no-store`, loopback-only and production-forbidden. A
  local API failure renders a bounded localized state and never falls back to
  demo data.
- Rationale: The owner can review real developer-key data through the same UX
  intended for production without duplicating layouts or weakening the explicit
  data-mode boundary. Server mapping keeps aggregate and Specialist Score
  calculation in worker/database projections rather than the browser.
- Consequence: Search, player, match, champion-role, matchup and specialist
  flows can be exercised locally once API/worker/infrastructure listeners are
  running. Static champion discovery remains usable while the API is down;
  contract-backed pages fail closed with safe codes. Public real-data mode,
  crawler access and production credentials remain inactive.
- Revisit: Before activating a public provider, after any aggregate/specialist
  contract change, when a distinct expired-key API error is standardized, and
  after the next full live-service EN/TR browser run.

## D-046 — Data Dragon version and asset resolution is per match and pinned

- Decision: In local ingestion, fetch Riot's official Data Dragon version list
  server-side, retain only semantic pinned versions, and resolve each normalized
  match's `gameVersion` independently. Persist the selected version with the
  normalized match and fill a previously missing value during an idempotent
  duplicate refresh. Advance the shared ingestion method to
  `riot-ingestion-v1.2.0`. The web loads versioned localized champion/item/rune
  catalogs from the official Data Dragon origin and maps only normalized IDs to
  typed descriptors; it never uses `latest` or a community mirror.
- Rationale: A 20-match history crossed four patch versions, so one process-wide
  asset version would silently mislabel older matches. Riot's official version
  response also includes legacy `lolpatch_*` labels that are not valid semantic
  CDN versions. Persisting the actual selected version makes rendering and
  reprocessing explainable.
- Consequence: Local profile/history/match pages can show localized profile,
  champion, item, rune and stat-shard art while retaining a controlled fallback
  for missing assets. Data Dragon catalog failure does not become fixture data,
  and public activation remains separately gated. Existing rows without a
  selected version are repaired only through an authorized refresh.
- Revisit: On every Riot/Data Dragon contract change, when a match patch has no
  semantic version match, before changing static-data retention/cache policy,
  before public activation, and before adding any non-Data-Dragon game asset
  source.

Official basis: [Riot League and Data Dragon documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-16, classification **confirmed official static-data source with documented patch-lag risk**, revalidate on each trigger above.

## D-047 — Match detail focus is explicit opaque navigation context

- Decision: Include normalized creep score in the public match-summary
  contract. When a player, history, or specialist surface links to match
  detail, append only the opaque SummonStats player ID as focus context. The
  server validates its shape and selects the participant whose optional opaque
  association matches it. Never choose focus from the winning team. If the
  context is absent or does not match, use the first normalized participant as
  a deterministic neutral fallback and omit player-specific return context.
- Rationale: A match is shared by ten participants. Selecting the first winner
  caused a profile loss row to open another participant's result, KDA, build
  and runes. The existing match-detail contract already carries optional
  opaque participant associations, so the intended perspective can be
  preserved without exposing PUUID or upstream identifiers.
- Consequence: Profile/history/specialist match rows display stored CS and open
  a consistent player-focused detail. Direct match links remain useful but do
  not claim a player perspective unless the opaque association resolves. The
  view model and URL may contain opaque `ply_` IDs only; provider fallback and
  frontend-derived match facts remain prohibited.
- Revisit: When adding team/player display identities, shareable match URLs,
  public search indexing, ownership context, participant suppression, or any
  match-detail contract change.

Implementation basis: `MatchSummarySchema`, optional opaque
`MatchParticipant.playerId`, normalized participant persistence, and the local
real-data browser regression verified 2026-07-17. Classification **internal
identity/presentation integrity boundary**; revalidate on each trigger above.

## D-048 — Local champion discovery uses the complete pinned catalog

- Decision: Build the local champion directory from every champion in the
  pinned localized Data Dragon catalog. Each card opens a role-selection hub;
  the five role values are query dimensions, not claims that a champion has an
  observed or recommended role. Resolve champion-role and matchup paths by the
  validated catalog slug. A valid combination with no stored projection
  renders `insufficient_sample` with no metrics, builds or runes rather than a
  404, fixture fallback or frontend calculation.
- Rationale: The complete Data Dragon roster was already rendered, but role
  navigation and aggregate lookup still depended on an eight-champion demo
  allowlist. This made most cards inert and blocked stored local aggregates for
  champions such as Nami and Mel. A role selector plus an honest empty cohort
  preserves discovery without inventing meta-role facts.
- Consequence: Local users can inspect any canonical champion and request any
  supported role/opponent combination. Metrics still come only from validated
  API projections; unknown or malformed slugs remain 404, and the public demo
  retains its deliberately small fixture allowlist. Local champion-role
  headings disclose the metric envelope's actual rank band, patch range and
  region distribution instead of hard-coding `MASTER+`.
- Revisit: Before public provider activation, when adding an aggregate
  availability index, when role taxonomy changes, on every Data Dragon catalog
  contract change, or before displaying role popularity/recommendation.

Official basis: [Riot League and Data Dragon documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-16, classification **confirmed official static-data source / internal query-navigation boundary**, revalidate on each trigger above.

## D-049 — Valid local mode owns the localized homepage entry point

- Decision: On `/en` and `/tr`, detect the server-only local web configuration
  before rendering demo content. Redirect to `/local/{locale}` only when local
  mode is explicitly enabled, `NODE_ENV` is not production, the API origin is
  valid and its hostname is loopback. Otherwise render the isolated demo as
  before. Do not let the demo search call Riot or fall back to local data.
- Rationale: The demo search correctly rejects every Riot ID except its fixed
  fixture, but that was confusing on a workstation where the real loopback API
  and worker were already active. An explicit entry-point selection makes the
  active data mode obvious without merging providers or weakening the
  production prohibition.
- Consequence: Opening `http://localhost:3000/tr` in a correctly configured
  local Riot session lands on `/local/tr`, where searches enqueue the real
  worker path. Production and invalid configurations cannot activate this
  redirect. Direct demo fixtures remain available only when local mode is not
  selected.
- Revisit: When introducing a reviewed public real-data provider, changing
  local route topology, adding middleware/proxy routing, or changing the
  production runtime selector.

Implementation basis: `readLocalRiotWebConfig`, the non-throwing validated
configuration selector, route-level redirect regression tests, and localhost
browser verification on 2026-07-17. Classification **internal data-mode routing
boundary**; revalidate on each trigger above.

## D-050 — Account presentation state comes from the same-origin BFF

- Decision: Always render the semantic account workspace shell and let each
  route-scoped client presenter map the exact same-origin BFF response to
  loading, signed-out, rate-limited, unavailable/misconfigured, error or ready
  UI. Do not use server presentation configuration to hide the child route.
  Browser-ready review may intercept the network contract, but application code
  must not gain a private fixture provider.
- Rationale: The former layout-level configuration branch correctly failed
  closed but made a contract-mocked ready-state browser test impossible and
  duplicated capability presentation outside the route controller. The BFF is
  already the authoritative cookie/origin/no-store/allowlist boundary.
- Consequence: Disabled builds still show the explicit no-fictional-data state
  returned by the BFF. A mocked valid account response can exercise the real
  presenter without credentials or managed services. No authentication,
  ownership, privacy, origin, cookie or upstream authorization rule changes.
- Revisit: When the BFF error envelope changes, before enabling managed email
  sessions, when adding RSO ownership, or if server-rendered private account
  data is proposed.

Implementation basis: account BFF configuration/route tests, route-scoped
presenters, account state-mapping tests and disabled/mocked-ready Playwright
coverage on 2026-07-17. Classification **internal private-presentation and test
boundary**; revalidate on each trigger above.
