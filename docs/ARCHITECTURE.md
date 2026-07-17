# Architecture

Status: Approved target architecture; M1–M6 implemented locally; M7/M8 review-safe foundations implemented with activation gates

Last updated: 2026-07-16

## Architecture principles

- Start as a modular monorepo and a small number of independently deployable processes, not microservices.
- Keep Riot access, ingestion, normalization, analytics, and presentation separate enough to test and replace independently.
- Prefer asynchronous refresh and immutable/versioned projections over long request chains.
- Treat source freshness, method version, confidence, and limitations as domain data.
- Keep browser and companion clients untrusted; secrets and privileged computation remain server-side.
- Fail closed on absent credentials, policy gates, or schema validation.

## Monorepo shape

```text
apps/
  web/                 Next.js public, account, and /admin UI
  api/                 Fastify REST and future WebSocket server
  worker/              BullMQ schedulers and processors
  companion/           Fixture-only bilingual M7 review app; native Tauri deferred
packages/
  database/            Drizzle schema, migrations, repositories
  riot-api-client/     Routing, DTO validation, budgets, retries
  contracts/           OpenAPI source and generated public types
  analysis/            Deterministic benchmark, score, and progress evaluation
  ai/                  Grounded explanation policy, validation, provider ports, and fallback
  companion-core/      Closed live-state policy, polling, options, relay, and pairing primitives
  expansion/           Region, verification, commercial, and analytics-store evidence gates
  recommendation-engine/
  otp-ranking/
  privacy/             Export encryption and private object storage
  ui/                  Tokens and accessible components
  config/              Typed environment and shared configuration
```

Do not create `apps/admin`; protected admin routes live in `apps/web`. Do not create a concrete local Game Client transport or Tauri bridge until the exact companion interface is approved. The current `companion-core` source port has no network implementation.

## Runtime components

### Web

- Next.js App Router with server rendering and cache revalidation for public, SEO-relevant pages.
- English canonical routes and Turkish localized routes; locale negotiation never changes canonical identity.
- Calls the API using a server-side/public client generated from OpenAPI.
- Contains no direct Supabase database client, Riot credential, score logic, or raw Riot DTO dependency.
- Admin pages require authenticated server-side authorization and audit every mutation.

### API

- Fastify modules: identity/search, players, matches, champions, matchups, specialists, refresh status, accounts, administration, and later live sessions.
- TypeBox/JSON Schema-backed request/response validation and generated OpenAPI.
- Read paths query normalized tables/projections and return stale data with freshness metadata when allowed.
- Refresh paths validate abuse limits, enqueue work, and return `202` status IDs.
- The API never synchronously fans out across multiple Riot endpoints for a page response.

### Worker

- BullMQ queues separated by `interactive`, `discovery`, `ingestion`, `normalization`, `analytics`, `maintenance`, and later `live` control work.
- One scheduler creates recurring jobs; processors use unique idempotency keys and database constraints.
- Worker concurrency is dynamically capped by the shared Riot budget manager, not only CPU.
- DLQ entries retain safe error metadata and a reference to eligible source payloads, not secrets.

### Companion (deferred)

- Tauri 2 with React UI and minimal Rust capabilities.
- Polls only documented local Live Client Data HTTPS subsets after active-match detection.
- Maintains local rules/cache for offline usefulness; backend relay is optional and ephemeral.
- Stores device secrets in Windows credential storage and ships without the Riot API key.

## Data flow

```text
Browser search
  -> API validation / suppression check
  -> cached player response or 202 refresh status
  -> interactive BullMQ job
  -> Riot routing + shared rate budget
  -> compressed raw object (30-day TTL)
  -> schema validation and normalized PostgreSQL facts
  -> deterministic analysis / aggregate projections
  -> cache invalidation
  -> versioned API response
```

High-elo discovery follows the same pipeline at lower priority, beginning with official Master/Grandmaster/Challenger ladder entries. A failure at one stage records state and stops dependent projections; it never silently fabricates data.

The M2/M3 runtime returns `503 real_data_unavailable` by default. Explicit `local_development` mode registers durable source/normalized/read repositories, an atomic Redis budget, server-only Riot HTTP source, BullMQ processor and protected-identity keyring. It is physically forbidden in production, forces API and Redis to loopback, stores raw objects below an ignored local root and has no fixture fallback. Runtime modules create no connection on import. The normal bilingual site remains demo-only; a separate `/local/{locale}` server-rendered surface consumes only the loopback API. A future public mode must replace local raw storage/key parsing with reviewed managed object storage/KMS and pass the production-key gate rather than relaxing the local selector.

The local M4 implementation adds application identity/session/preferences/saved-link/privacy/device, execution-lease, dispatch-outbox, export-metadata, audit-idempotency, opaque DLQ, and opaque deletion-request migrations plus authenticated API boundaries. Auth.js and database account mode remain independently fail-closed. Privacy execution returns a random lease token while storing only its domain-separated hash; conditional updates recover expired leases, periodic heartbeats extend only the active token, and stale completion/failure is fenced. Dispatch has an independent hashed lease, attempt schedule, receipt, and DLQ path. The batch dispatcher publishes the durable key as fixed `ss-{sha256}` identity; an early consumer can atomically acknowledge that evidence before the publisher.

`PRIVACY_WORKER_MODE=live` constructs separate Redis publisher/processor connections, bounded maintenance concurrency, outbox polling, expiry cleanup, and graceful shutdown only after PostgreSQL, TLS Redis, private Supabase storage, and versioned keyring validation. BullMQ receives a larger transport retry budget than the authoritative PostgreSQL execution budget; PostgreSQL alone decides terminal state. The shared privacy package gzip-compresses explicit owner snapshots, encrypts them with AES-256-GCM and authenticated request/expiry/key-version context, and exposes only owner-authorized API/BFF downloads. Purge deletes external exports first, then transactionally removes direct application data, scrubs retained audit lineage, suppresses verified Riot subjects, deletes current direct Riot identity facts, and schedules versioned projection rebuilds. Verified Riot deletion accepts a restricted lookup hash rather than raw PUUID, writes suppression before purge, and completes only after rebuild success evidence. DLQ replay requires an active database admin grant, exact session/origin and rate budget, creates a new durable job, and writes idempotent audit evidence. Every runtime remains disabled by default; managed-service/restart/restore proof is an activation gate.

The web has another independently disabled BFF mode: it requires ready email auth plus a clean API origin, proxies only the documented account path/method matrix including owner export download, forwards exactly one allowlisted Auth.js cookie, bounds mutation JSON, preserves canonical origin evidence, and expires that cookie only after server-side logout succeeds. The bilingual account surface renders explicit disabled/misconfigured states rather than private fixtures. OAuth identities remain rejected physically, and the public ownership-capability response remains `disabled_pending_riot_approval`.

M5 keeps calculation purity while connecting it through explicit ports. `@summonstats/analysis` has no environment access, clock reads, network calls, persistence, user identity, raw Riot DTOs, or presentation prose; callers supply versioned observations and time. The analytics worker converts eligible benchmarked metrics into versioned deterministic findings, a computed/suppressed score, trends and weekly summaries, then calls an idempotent database publisher. The repository accepts only opaque owner/player references and verifies an active, unrevoked `owned` link with `rso` evidence before any write or read. Physical projections are private, versioned, exportable and purgeable. API, generated SDK, exact BFF routes and bilingual UI contain no scoring logic and cannot turn the feature public. Missing ownership produces the explicit gate; missing eligible evidence suppresses output. Live activation still depends on RSO approval, normalized M2 facts, representative cohorts, statistical review/backtests and deployed UX evidence.

M6 preserves the same deterministic-facts boundary. `@summonstats/ai` receives only bounded structured findings already selected by server policy; it rejects identity, credentials, URLs, arbitrary prompt text, unsupported numbers, unsafe gameplay requests, and ungrounded actions. The engine owns canonical hashes, cache/in-flight collapse, budget authorization/settlement, provider timeout and strict response validation, then returns an exact structured response or localized deterministic fallback. A generic HTTPS provider adapter is server-only and exact-host allowlisted. The worker receives only an opaque explanation ID; its repository rechecks RSO-backed ownership, source finding confidence/hash, lease token and attempt fencing before publication. API/BFF/UI expose evidence references and fallback state but no prompt, provider credential, raw model output, cost controls, PUUID, or Riot identity. The runtime remains disabled unless explicit rollout, reviewed provider data controls, and durable cache/budget ports are supplied.

## Module boundaries

- `riot-api-client` owns hosts, authentication headers, header parsing, retry classification, DTO validation, and request telemetry. It does not write domain tables.
- Worker processors own orchestration and idempotency. They call source clients, object storage, and repositories.
- `database` repositories expose domain operations and transactions; UI/API code does not issue ad-hoc SQL.
- Normalizers convert accepted Riot DTO versions into internal facts and record source/parser versions.
- Ranking, recommendation, and analysis packages consume normalized facts only, never raw external DTOs.
- `contracts` is the public schema source of truth. Fastify generates the OpenAPI artifact, and the TypeScript client is generated from that artifact with deterministic drift checks rather than manually duplicated.

## Caching

- Next.js/CDN: public page output keyed by locale and opaque resource ID; short stale-while-revalidate windows.
- Redis: rate budgets, BullMQ, refresh status, short-lived response cache, locks, feature flag snapshots, and future live sessions.
- PostgreSQL: durable normalized facts and versioned projections; not used as a distributed lock substitute.
- Object storage: compressed raw payloads and export artifacts with lifecycle policies.
- Every cache entry includes data/method version in its key. Policy-disabled or deleted resources invalidate all layers.

## Authentication and authorization

- Auth.js email magic-link identities authenticate application users/admins. The implemented preparation uses server-side database sessions; email auth defaults to disabled and requires a managed database, secret, HTTPS origin, and verified transactional-email sender before activation.
- The API accepts one allowlisted Auth.js database-session cookie, rejects bearer/ambiguous credentials for web account routes, and checks expiry plus active lifecycle on each request. Mutations require the exact configured web origin; privacy requests also require a hashed idempotency scope.
- Current-session logout deletes only the authenticated user's exact session token and remains available if the distributed mutation-budget store is unavailable. Active-device reads/revocations are user-scoped and expose no credential/public-key material.
- Budgeted account mutations consume hashed-subject global and operation-specific windows through an atomic store contract. `ACCOUNT_RATE_LIMIT_MODE=redis` selects a lazy ioredis adapter whose Lua operation atomically reads, admits/increments, and preserves one fixed window per call; the API must connect before listening and closes the client with the database. Missing/failing store is a `503`, an exhausted window is a `429` with `Retry-After`, and no process-local adapter is selected as production fallback. A versioned Node diagnostics channel publishes only operation, global/operation scope, outcome, and bounded retry evidence; it never publishes a user ID, hash, Redis key, session, or error body, and observer failure cannot change budget behavior. The isolated real-Redis suite exists but managed Redis concurrency/server-restart/load execution and a reviewed metrics exporter remain incomplete.
- Because web and API deploy separately, the implemented Next.js BFF forwards one host-only session cookie and the canonical origin over HTTPS for an exact account route/method allowlist. It drops unrelated cookies and request/response headers, applies a ten-second upstream timeout, returns sanitized failures, and defaults to disabled. Browsers do not receive database credentials or directly query Supabase.
- Role authorization uses explicit `admin`, `analyst`, and `support` grants; ordinary account access is derived from the authenticated user rather than a role grant. Least privilege is enforced at API boundaries.
- Riot account ownership is represented by a separate link whose evidence type is `rso`; saving/following a public profile never creates ownership.
- RSO integration is deferred until Riot supplies approved client instructions. Use authorization code, state, nonce, exact redirect allowlists, encrypted tokens, rotation, unlink, and revoke.
- Supabase is infrastructure only; browsers do not receive service-role access.

Official RSO approval dependency: [Riot FAQs](https://developer.riotgames.com/docs/faqs), reverified 2026-07-15, classification **confirmed approval gate**, revalidate when production approval is granted, before provider implementation/ownership claims, and before release.

## Live-session architecture (proposed; transport deferred)

1. Companion authenticates the user/device and requests a 128-bit one-time pairing ticket, valid five minutes.
2. QR code contains only a relay URL and opaque ticket; the ticket is consumed once.
3. Browser/phone authentication confirms the same application user before pairing.
4. Backend issues device-bound, revocable live-session credentials; WSS carries minimized deltas.
5. Redis stores ephemeral state with a two-hour hard cap and end-of-game plus ten-minute cleanup.
6. Relay logs metadata only. The companion remains useful locally if the relay disconnects.

The documented Live Client Data source and unsupported League Client distinction come from [Riot League documentation](https://developer.riotgames.com/docs/lol), reverified 2026-07-16, classification **documented local source / unsupported LCU / approval-sensitive live behavior**, revalidate before native adapter implementation, every endpoint/field/rule/relay change, and every release. Product changes require Developer Portal audit under [Riot general policy](https://developer.riotgames.com/policies/general), reverified 2026-07-16, classification **confirmed product-audit policy**, same triggers.

M7 review preparation keeps the transport boundary absent. The core's injected source normalizes only approved self/game values; polling cannot exceed 1 Hz, transient state expires at end plus ten minutes, recommendations are zero-to-three alternatives, relay deltas are minimized, and pairing records retain only a hash. The review app has no connection capability. Native Tauri permissions, localhost TLS, OS credential storage, pairing persistence, WebSocket relay, updates and signing remain separate post-review work.

M8 preparation is another pure decision boundary. `@summonstats/expansion` maps every official platform to a disabled rollout wave and evaluates evidence without mutating configuration. Commercial and verified-profile evaluators can report eligibility but contain no payment, entitlement, identity evidence or public claim. The analytics-store evaluator requires two consecutive optimized measured SLO misses and never provisions a vendor.

## Observability

- Propagate `requestId`, `jobId`, source route/cluster, and safe resource IDs through traces.
- Metrics: HTTP latency/error, cache hit, queue delay/depth, job attempts, DLQ, Riot budget utilization, 429/5xx, source freshness, parser failures, aggregate lag, and cost per ingested match.
- Structured logs redact keys, authorization, tokens, email, PUUID, Riot ID, and payload bodies.
- Alerts are regional and queue-specific so one failing route does not stop unrelated reads.
- Sentry captures sanitized exceptions/traces; PostHog captures consented product events without raw Riot identifiers.

## Scaling and evolution

- Scale API replicas statelessly; coordinate budgets and work in Redis/PostgreSQL.
- Partition large match/fact tables by game start month when measured size requires it; define partition keys in the initial schema.
- Scale worker pools per queue and cluster, bounded by budgets.
- Add read replicas/materialized views only after query evidence.
- Consider ClickHouse only when retained analytical facts, aggregate rebuild time, or percentile queries exceed documented PostgreSQL SLOs for two consecutive review periods.
- Extract a service only when it needs independent ownership, security boundary, deployment cadence, or scaling—not merely because it is a package.

## Failure modes

| Failure                       | Behavior                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Riot 429                      | Pause affected budget for `Retry-After`; serve stale data; reschedule                          |
| Riot 5xx/timeout              | Capped jittered retry, circuit break route/cluster, then DLQ                                   |
| DTO drift                     | Quarantine raw object, mark normalization failed, alert; do not accept unknown shape silently  |
| Redis unavailable             | Reads continue from PostgreSQL where safe; refresh/worker mutations fail closed                |
| Object storage unavailable    | Do not acknowledge source ingestion until durable raw write or explicit no-raw policy succeeds |
| Projection failure            | Preserve normalized facts and replay versioned projection job                                  |
| Deletion request              | Suppress, revoke, delete direct records, invalidate cache, rebuild affected projections        |
| Production key absent/revoked | Stop real ingestion and public real-data refresh; never load fixtures                          |

## Architecture acceptance

- All external DTOs validate at the adapter boundary.
- Public contracts contain no PUUID, encrypted summoner identifier, secret, or raw payload.
- A duplicate job and a replay produce the same durable result.
- A regional outage does not invalidate unrelated cached data.
- Every derived response can identify its source snapshot and method version.
- Production cannot select the demo provider without an explicit build-time failure.
