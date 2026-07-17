# Deployment

Status: Managed-startup deployment plan

Last updated: 2026-07-16

## Environments

| Environment | Data                             | Riot access                                                | Purpose                                                |
| ----------- | -------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------ |
| Local       | Tests and explicit demo fixtures | Developer key only when manually supplied; never committed | Development                                            |
| Preview     | Synthetic/demo fixtures only     | No Riot key                                                | Pull-request UI review                                 |
| Staging     | Private real data                | Development/personal key until production approval         | Contract and operational validation; access restricted |
| Production  | Real data                        | Production key only                                        | Public service after approval                          |

Production and preview builds fail when their provider mode violates this table. Demo mode is visibly labeled and cannot become an upstream fallback.

Local real-data development uses `RIOT_DATA_MODE=local_development` in API and worker only. API startup forces `127.0.0.1`; both processes reject the mode in production and require loopback Redis. The worker alone accepts `RIOT_API_KEY`, identity encryption/HMAC keys and ignored local raw storage. The web independently requires `LOCAL_RIOT_WEB_MODE=enabled` plus a loopback `SUMMONSTATS_API_BASE_URL` and exposes real data only below `/local/en` or `/local/tr`. Apply migrations with `pnpm db:migrate` and start the three processes with `pnpm dev:riot-local`; full owner steps are in [OWNER_ACTIONS.md](OWNER_ACTIONS.md).

## Managed services

- Vercel: Next.js web and CDN.
- Railway: containerized Fastify API, worker processes, and persistent Redis compatible with BullMQ.
- Supabase EU: managed PostgreSQL, connection pooling, backups/PITR plan, and object storage lifecycle rules.
- Sentry: sanitized error/tracing telemetry.
- PostHog: consented product analytics and feature flags with restricted identifiers.
- GitHub Actions: CI, migration validation, container builds, deployment gates, and release evidence.

Keep Dockerfiles and standard PostgreSQL/Redis interfaces so vendors can be replaced. Do not expose Supabase database/storage service credentials to browsers.

## Deployables

### Web

- Build once per commit with environment-specific public configuration only.
- Use API base URL, locale, and safe analytics identifiers as public values.
- Apply CSP, security headers, canonical URLs, and source-map upload without publishing secrets.

### API

- Stateless container behind HTTPS, health/readiness endpoints, graceful drain, and migration compatibility checks.
- Maintains persistent Redis/PostgreSQL pools and future WebSocket connections.
- Does not run schedulers or long jobs inside request processes.

### Worker

- Separate worker image/process using the same commit and shared packages.
- Split queue concurrency by environment variables; one elected scheduler creates recurring jobs.
- Graceful shutdown stops claiming jobs, finishes within a limit, then returns work safely.

### Companion

- Current artifact is a review-only Vite build with `connect-src 'none'`; it is not distributed as a companion and has no native/local/relay capability.
- Post-review Windows artifact requires Tauri 2, signed installer, reproducible version metadata, update-signature validation, and staged rollout.
- No Riot API key or server secrets in build-time or runtime resources.

## Secrets

Server-only variables include:

- `DATABASE_URL`, migration database URL, and pool settings.
- `REDIS_URL`.
- `RIOT_API_KEY`.
- `AUTH_SECRET`, email provider credentials, and later approved RSO client material.
- Object-storage credentials.
- Sentry/PostHog server secrets.
- AI provider credentials and cost controls.

Public variables are allowlisted explicitly; the configuration package rejects unknown/missing values and prevents server-only imports into client bundles. Rotate credentials per environment and immediately after suspected disclosure.

Current M4 preparation uses `AUTH_MODE=disabled` by default. Selecting `email` additionally requires `AUTH_URL` as a clean HTTPS origin (localhost HTTP only), `AUTH_SECRET`, `AUTH_RESEND_KEY`, `AUTH_EMAIL_FROM`, and `DATABASE_URL`; partial or unsafe configuration fails closed. `AUTH_MODE`, `AUTH_URL`, and the sender address remain server configuration even though they are not all credentials. No RSO variable/provider is accepted before approval and a new reviewed release.

The API separately uses `ACCOUNT_DATA_MODE=disabled`. Selecting `database` requires `DATABASE_URL` and a clean `PUBLIC_WEB_ORIGIN`; startup fails on partial/unsafe values and closes the database pool with Fastify. Account budgets independently default to `ACCOUNT_RATE_LIMIT_MODE=disabled`. Selecting `redis` is valid only with database account mode, requires `REDIS_URL`, connects before the API listens, and closes with the API runtime. Remote production endpoints must use `rediss://`; localhost development may use `redis://`.

Database account mode does not select a process-local mutation limiter. When Redis mode is selected, the adapter uses a namespaced hashed global/per-operation key and one atomic Lua fixed-window operation per budget. Disabled, unavailable, or malformed budget state returns `503 account_rate_limit_unavailable`; exhausted windows return `429` with `Retry-After`. Current-session logout remains independently available so users can terminate access during a Redis outage. Redis keys and diagnostics events must not contain email, opaque public IDs, raw or hashed user IDs, session tokens, Riot identifiers, request bodies, Redis URLs, or error bodies. The versioned diagnostics event contains only operation, scope, outcome, and bounded retry evidence; exporters must aggregate these fields without request correlation to identity.

`pnpm test:redis` is deliberately separate from the default unit suite and fails unless `TEST_REDIS_URL` identifies an isolated real Redis database. It creates only random, namespaced keys with expiries of at most five seconds and never flushes the database. Run it for every managed topology/configuration change. Do not activate account mutations until that deployment passes concurrent consumption, expiry, client replacement, server restart, outage, multi-replica abuse-load, and reviewed telemetry-export/dashboard validation.

Privacy job persistence, independently fenced execution/outbox repositories, fixed prepared BullMQ identity, periodic heartbeat, encrypted artifact/purge adapters, verified Riot deletion, expiry cleanup, and authorized DLQ replay are implemented. `PRIVACY_WORKER_MODE` defaults to `disabled`; selecting `live` requires `DATABASE_URL`, `REDIS_URL`, `ACCOUNT_EXPORT_STORAGE_MODE=supabase`, a clean `ACCOUNT_EXPORT_STORAGE_URL`, private bucket, server-only service-role key, canonical JSON `ACCOUNT_EXPORT_KEYRING`, current key version, and bounded polling/cleanup/concurrency values. Production Redis must use `rediss://`, storage must be non-local HTTPS, and partial configuration prevents startup. API export download is independently selected by `ACCOUNT_EXPORT_STORAGE_MODE=supabase` in database account mode and uses the same keyring so prior versions remain decryptable during rotation.

The live process opens separate Redis publisher/processor connections, starts bounded maintenance concurrency only after both connect, polls PostgreSQL outbox state, cleans expired artifacts, emits a closed identifier-free event schema, and drains on shutdown. BullMQ transport attempts are deliberately higher than authoritative PostgreSQL execution attempts so stale-lease delivery does not decide terminal state. The outbox uses a 5–300 second dispatch lease; execution uses a 5–900 second lease and runtime heartbeat. Payload processing passes the durable idempotency key into the claim to close publish-before-ack races. Before activation, the configured deployment must still prove publish/ack crash, Redis/worker restart, duplicate delivery, key rotation, object-store outage/lifecycle, migration/restore, deletion backlog, and replay metrics without tokens or identifiers.

The web separately uses `ACCOUNT_BFF_MODE=disabled`. Selecting `enabled` requires the complete `AUTH_MODE=email` configuration plus a clean `SUMMONSTATS_API_BASE_URL`. The BFF forwards one host-only Auth.js session cookie and the canonical origin over HTTPS for only the allowlisted account route/method matrix; it must never log either value. Enable `AUTH_MODE=email`, `ACCOUNT_DATA_MODE=database`, and `ACCOUNT_BFF_MODE=enabled` as one reviewed deployment change only after managed database/email integration and browser security evidence pass. None of these modes enables RSO, privacy workers, or public Riot data; each remains an independent deployment gate.

The worker separately uses `AI_EXPLANATION_MODE=disabled`. Selecting an enabled deterministic or HTTP mode requires an explicit locale allowlist, rollout percentage, provider-policy version, and injected durable cache and reservation-ledger adapters; there is no process-local production fallback. HTTP mode additionally requires one exact HTTPS endpoint, provider/model IDs, server-only bearer token, recorded provider privacy-review version, and explicit acknowledgement of reviewed data controls. The provider adapter follows no redirects and receives only canonical structured findings. Rollout hashing uses a one-way subject budget key, while jobs and API contracts carry only opaque explanation/report/finding IDs. Before external generation, prove managed multi-replica cache/budget concurrency, restart/outage/kill-switch behavior, global cost cutoff, identifier-free telemetry, credential rotation, provider no-training/no-retention/deletion behavior, and real English/Turkish golden/red-team results. Keep rollout at zero/disabled when any dependency or review expires.

M7 has no live deployment mode. The review app accepts only `review_fixture`; any other value fails before render. It contains no Tauri/Live Client/relay/pairing dependency, its CSP blocks connections, and `/v1/system/companion-capability` is literal-disabled. A post-review native deployment requires a new decision, reviewed Tauri/Rust/MSVC lockfiles, capability/permission manifest, root-certificate handling, managed pairing/relay/device state, Windows Credential Manager, signing/update keys, traffic capture and rollback runbook.

M8 has no activation variable. `/v1/system/expansion-capabilities` remains literal-disabled, and pure evaluators do not mutate configuration. Enabling a platform, verified profile, paid tier or analytics store requires a separate reviewed code/config change with the evidence recorded in the rollout decision; credentials or billing keys alone cannot activate them.

Riot requires HTTPS and prohibits exposing API keys in code or distributed binaries. Source: [Riot general policy](https://developer.riotgames.com/policies/general), verified 2026-07-14, classification **confirmed security policy**, revalidate before deployment and every release.

## CI/CD gates

Pull request:

1. Documentation lint/link checks.
2. Formatting, lint, typecheck, unit/contract/statistical tests.
3. Integration tests with ephemeral PostgreSQL/Redis and mock Riot server.
4. Web E2E, accessibility, responsive, and visual regression.
5. Build web/API/worker; dependency and secret scan.
6. Generate migration plan and OpenAPI diff artifacts.

Staging deployment:

1. Require protected branch and passing CI.
2. Apply backward-compatible migration before application rollout.
3. Deploy API/worker/web, run smoke and route matrix tests.
4. Run private real-data probes only when a non-public key is valid.

Production deployment:

1. Require production-key and compliance evidence gates.
2. Back up and validate migration rollback/forward-fix path.
3. Deploy API compatible with both old/new schema, then worker, then web.
4. Canary feature flags by platform; monitor budgets, errors, queue lag, and freshness.
5. Roll forward or disable feature flags; do not roll back a destructive migration.

## Infrastructure SLOs

- Public cached-read availability target: 99.9% monthly after production launch.
- Cached API read p95: under 500 ms.
- Refresh submission p95: under 750 ms, excluding background completion.
- Interactive queue start p95: under 10 seconds when Riot budgets are available.
- Freshness targets follow [API_AND_DATA_SOURCES.md](API_AND_DATA_SOURCES.md).
- Recovery point target: 15 minutes for PostgreSQL after PITR is enabled.
- Recovery time target: four hours for core public reads; longer for complete aggregate rebuild.

## Backups and disaster recovery

- Enable daily backups and PITR before production; test restore quarterly in an isolated project.
- Version object-storage lifecycle and bucket policy; raw objects are disposable after normalization/retention, exports are not backups.
- Store infrastructure/configuration definitions in the repository after implementation approval, never secrets.
- Rebuild Redis queues/caches from PostgreSQL job/projection state where possible.
- Maintain runbooks for database restore, Redis loss, production-key revocation, Riot cluster outage, schema drift, and deletion backlog.

## Monitoring and alerts

- Uptime and p95 latency per route class.
- API/worker error and saturation.
- Riot 429/5xx and budget headroom per platform/cluster/method.
- Queue depth/oldest age, retries, stalled jobs, DLQ.
- Source freshness and normalization/aggregate lag.
- Database connections/storage/slow queries, Redis memory/eviction, object lifecycle failures.
- Security/auth anomalies, deletion SLA, and fixture-provider attempts in non-demo environments.

## Cost posture

MVP infrastructure is medium-high complexity: three deployables plus PostgreSQL, Redis, object storage, CI, monitoring, and analytics. Establish monthly budgets and per-match ingestion cost before enabling broad discovery. Rate-limit and cost budgets can disable low-priority backfill while preserving interactive refresh.

Evaluate ClickHouse/TimescaleDB only if two consecutive monthly reviews show PostgreSQL cannot meet aggregate SLOs after indexing/partitioning/materialized projections. Evaluate Kubernetes only if container count, scheduling, or multi-region requirements exceed managed-platform capabilities.

## External launch gates

- Verified domain, published legal/privacy/deletion pages, and required Riot disclaimer.
- Product registered with accurate feature/data-source metadata.
- Production API key for all public real-data paths; personal/development keys cannot serve public alpha/beta. Source: [Riot key documentation](https://developer.riotgames.com/docs/portal), verified 2026-07-14, classification **confirmed**, revalidate at application and release.
- RSO approval before ownership linking. Source: [Riot FAQs](https://developer.riotgames.com/docs/faqs), verified 2026-07-14, classification **confirmed approval gate**, revalidate after production approval.
- Windows code-signing certificate and live-feature review before companion distribution.
