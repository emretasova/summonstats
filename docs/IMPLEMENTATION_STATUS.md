# Implementation Status

Last updated: 2026-07-17

## Overall

**M0 is complete; M1 remains in progress; the M2 private real-data path is proven locally with operational hardening still open; M3 has a local developer-key implementation but remains public-release-gated; M4, M5, and M6 are locally implementation-complete; M7 and M8 preparation remains behind external gates.** The local Riot path is production-forbidden and loopback-only; no developer key may serve public users. M7 has no native Tauri/Game Client/relay distribution, and M8 activates no additional region, verified claim, payment, entitlement or alternate store.

## Milestone status

| Milestone                       | Status                                          | Evidence / blocker                                                                                                                                                                                                                                       |
| ------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0 Planning baseline            | Complete                                        | Required planning corpus created and owner authorized implementation                                                                                                                                                                                     |
| M1 Approval prototype           | In progress                                     | Monorepo, bilingual fixture routes, legal surface, browser/a11y/visual coverage, and CI workflow implemented; remote CI evidence, legal review, deployment, and Riot application remain                                                                  |
| M2 Private real-data foundation | Private data path proven; hardening in progress | One owner-selected EUW player completed PUUID-only ingestion, normalized 20 queue-420 matches and rebuilt projections; managed KMS/storage, generic Riot DLQ replay, dashboards and recovery drills remain                                               |
| M3 Wave 1 public MVP            | Local path implemented; public release gated    | Loopback-only search/status/player/match/champion-role/matchup/specialist UI and public API reads are implemented; public activation, dashboards, findings and full bilingual production evidence require production approval and managed infrastructure |
| M4 Accounts and RSO             | Local implementation complete; activation gated | Account/privacy UI/API, encrypted exports, purge/suppression/rebuild, fenced live worker, and audited replay pass locally; managed services, email, deployment evidence, and RSO approval remain                                                         |
| M5 Personal analysis            | Local implementation complete; activation gated | Pure calculations, rules, physical projections, worker, owner-only API/BFF/UI, goals, export/purge, and synthetic calibration pass; RSO, normalized real facts, representative review/backtests and deployed a11y remain                                 |
| M6 AI explanations              | Local implementation complete; activation gated | Grounded core, strict validation, budgets/cache/fallback, persistence/worker, API/BFF/UI and export/purge pass locally; ownership, provider/privacy/product review, managed adapters and real evaluation remain                                          |
| M7 Windows companion            | Review preparation complete; native work gated  | Policy/protocol core, disabled capability and bilingual no-network review fixture pass locally; exact Riot review, Rust/Tauri/native security, relay/pairing persistence, Windows/signing evidence remain                                                |
| M8 Expansion                    | Local preparation complete; activation gated    | Region/free-tier/verification/store-decision gates and capability contracts pass locally; Wave 1 operational data, platform proof, Riot approval, reviewed workflows/billing and measured store evidence remain                                          |

## Frontend program status

- FE-0 is complete: the approved frontend corpus lives under
  `docs/frontend/`; audit, page map, grouped page specifications, review log,
  recursive document checks, and link validation are present.
- FE-1 is complete: `@summonstats/ui` now has a typed design registry,
  semantic tokens, primitives, state components, component/layout recipes,
  media contracts. `@summonstats/static-data`
  provides pinned Data Dragon URL/version/locale/fallback and asset-rights
  boundaries. The development Design Lab is absent from the production route
  table. The logo derivative is review-only; landing-video transcoding remains
  excluded from served assets because FFmpeg is not installed locally.
- FE-2 is complete: public demo and local real-data surfaces share one semantic
  shell without sharing providers; they have explicit disclosures, review-only
  brand rendering, desktop/mobile navigation, global search entry, locale
  switch, skip link, policy notice, footer, and exhaustive shared state
  components. Route groups now SSR `lang="en"`/`lang="tr"` correctly without
  changing URLs. Local refresh failures expose only bounded codes, including
  expired/rejected key, not-found, rate-limit and upstream categories.
- FE-3 is implemented with a typed homepage view model, poster-only atmosphere,
  one primary search, product pillars, methodology trust and compact final
  search. Mobile and reduced-motion never request the 33.8 MB source video; the
  source is not served at any viewport.
- FE-4 is implemented for P03-P14. Player/history/match, champion directory and
  role pages, matchup finder/detail, specialist board/profile, methodology,
  split legal documents and localized system surfaces use typed view models.
  Demo and local presenters are shared while their providers remain separate.
  Local match/profile/history surfaces resolve localized champion, profile,
  item and rune art from a pinned official Data Dragon catalog; missing art
  remains an explicit visual fallback. Match summaries expose the normalized
  creep score, and profile/history/specialist links carry an opaque player
  context so match result, KDA, build, runes and return navigation remain
  focused on the selected player rather than an arbitrary participant.
  Unsupported mastery, full timeline, build/rune and score-breakdown contracts
  are shown as capability gates and are not inferred in the browser.
- FE-5 is implemented as A01-A10 semantic routes. Each private route loads only
  account self plus its relevant no-store BFF collection; the monolithic client
  dashboard and private fixture path were removed.
- FE-6 is closed as a contract gate audit: no `/admin` route exists because the
  required admin self/authz and read contracts do not exist. This is the
  approved fail-closed outcome, not a missing UI implementation.
- FE-7 is implemented for C01: the review companion consumes the active UI
  profile and semantic tokens with responsive focus/reduced-motion behavior.
  C02 remains absent pending Riot review, transport and pairing approval.
- FE-8 is implemented: the 2,814-line legacy stylesheet, compatibility layer,
  legacy route components, monolithic account dashboard and unused Tailwind
  pipeline are removed. Typed identifier-free telemetry defaults to no-op.
  Production build exposes the semantic route matrix without `/__design` or
  `/admin`.

## Implemented in the M1 foundation

- pnpm 11 and Turborepo workspace with strict TypeScript 6 configuration.
- Next.js 16 App Router web application with English and Turkish routing.
- Responsive homepage, player, match, champion, specialist index/profile, matchup, and legal routes.
- Visible demo-data notice across every localized surface, `noindex` metadata, and a health endpoint that reports `dataMode: demo`.
- Explicit data-mode guard: unsupported real-data modes fail closed and cannot fall back to fixtures.
- Shared contracts, UI primitives, and an executable Specialist Score v1 package.
- Fixture invariants plus Specialist Score unit/golden tests.
- Production-server Playwright coverage: bilingual search, route smoke tests, invalid-input behavior, keyboard navigation, axe WCAG A/AA scans, and desktop/mobile/tablet visual baselines.
- Executable documentation structure and local-link validation.
- Least-privilege Windows GitHub Actions workflow using the pinned pnpm toolchain and the full local validation/browser suite.
- Preserved source files under `graphics/`; registered the logo/video as
  `review_only`, generated a lossless cropped local/demo logo derivative, and
  enforced a fail-closed public-production rights gate while provenance and
  Riot IP review remain unresolved.

## Implemented in the first M2 foundation slice

- Fastify 5 API with OpenAPI UI and versioned `/v1/system/health`, `/v1/system/routing`, and `/v1/players/resolve` routes.
- TypeBox request/response schemas in the shared contracts package, including stable error envelopes and platform-scoped Riot ID validation.
- Resolution fails closed with `503 real_data_unavailable` by default; only tests inject a fake queue, and no PUUID appears in public responses.
- Exhaustive configuration for all 16 documented platform routes, four regional clusters, Wave 1 membership, and service route families.
- Case-insensitive `Retry-After` and `X-Rate-Limit-Type` parsing, retry/terminal classification, and deterministic full-jitter support without parsing untrusted Riot error bodies.
- Contract tests for OpenAPI generation, invalid requests, the disabled real-data boundary, the complete routing matrix, and public identifier leakage.
- Root `test:contract` and `test:riot` commands plus CI integration.

## Implemented in the second M2 foundation slice

- `packages/database` with Drizzle ORM/PostgreSQL configuration and the first additive, migration-controlled schema.
- Ten physical tables for restricted Riot identity, platform membership, queue-420 rank snapshots, raw-object metadata, durable job runs, dead letters, deletion/suppression, projection lineage, and audit records.
- Database constraints for opaque player IDs, all 16 platforms, queue `420`, hashed idempotency/suppression identifiers, source expiry, job attempts/priorities, uniqueness, and foreign-key deletion behavior.
- Fail-closed PostgreSQL URL parsing and an explicit connection factory; importing the package never connects to a database.
- Migration consistency checks and ephemeral PGlite integration tests that apply the real migration before verifying identity/platform persistence and durable duplicate prevention.
- `apps/worker` with six queue classes, deterministic SHA-256 job identity, capped exponential retries, bounded completed-job retention, BullMQ deduplication options, fail-closed Redis/TLS validation, and lazy Redis construction.
- A storage-independent execution boundary that suppresses duplicate delivery, records success/failure, fingerprints errors without persisting messages, and sends only the terminal failed attempt to a DLQ store.
- `msgpackr-extract` remains an explicitly denied optional native build; BullMQ uses the audited JavaScript fallback instead of running its install-time build script.
- No KMS adapter, database/Redis endpoint, live queue processor, Riot source adapter, or real-data provider was activated.

## Implemented in the first release-gated M3 slice

- `GET /v1/players/{playerId}` returns only opaque SummonStats identity, current Riot ID, official rank context, independent source freshness, response state, generation time, and limitations.
- `GET /v1/refresh-jobs/{statusId}` exposes a no-store asynchronous state envelope without leaking queue internals.
- Public player reads use `Cache-Control: public, max-age=60, stale-while-revalidate=300`; refresh state is explicitly non-cacheable.
- Both routes return `503 real_data_unavailable` unless explicit real read stores are injected; production startup provides only disabled stores.
- A pinned Hey API generator produces the TypeScript SDK from the committed Fastify OpenAPI artifact. CI compares the live schema, artifact hash, generated file hash, and generator version.
- The web has a server-only client boundary that fails when its API origin is absent, rejects embedded credentials/path/query state, and requires HTTPS outside localhost.
- `NEXT_PUBLIC_DATA_MODE=demo` remains the only accepted web mode, so M3 code cannot activate public Riot-backed pages accidentally.

## Implemented in the local developer-key M2/M3 slice

- An official-reference endpoint registry covers ACCOUNT-V1 Riot ID/PUUID lookup, SUMMONER-V4, LEAGUE-V4, CHAMPION-MASTERY-V4 and MATCH-V5 IDs/match/timeline with strict platform/regional URL construction.
- The server-only Riot client bounds timeout/body/JSON, refuses redirects, sends the key only through `X-Riot-Token`, classifies safe failures and coordinates conservative application windows through atomic Redis Lua state with 429 pause propagation.
- Raw Riot JSON is gzip-compressed, hashed, bounded to 16 MiB, stored for 30 days, and represented by source metadata only after object storage succeeds. Queue `420` match, participant, timeline, item-path, profile/rank/mastery normalizers drop unknown fields.
- Restricted PUUID and match ID values use authenticated AES-256-GCM envelopes plus a separate domain-separated HMAC lookup. Current SUMMONER/LEAGUE ingestion is PUUID-only; nullable encrypted-summoner columns remain legacy compatibility and are not populated. Public records use opaque `ply_`, `mat_` and `sts_` IDs.
- Migration `0010` adds normalized and aggregate projections; migration `0011` adds opaque durable job status; migration `0012` removes the obsolete mastery-level-10 upper bound. Generic execution uses hashed expiring leases, idempotent preparation, versioned deduplication, safe fingerprints and terminal DLQ movement.
- `RIOT_DATA_MODE=local_development` composes API, BullMQ worker, PostgreSQL, Redis rate budgets, local ignored raw storage and the ingestion processor. It is rejected under `NODE_ENV=production`; API bind and Redis must be loopback.
- Public read repositories serve player summaries, queue-420 match lists/details, aggregate contracts, specialist boards/profiles and refresh status. Rebuilds produce versioned champion-role/matchup aggregates and eligibility-gated Specialist Score projections.
- Separate `/local/en` and `/local/tr` routes provide real local search, polling, player and match rendering without importing or falling back to demo fixtures. The normal localized prototype remains fixture-only.
- Ingestion method `riot-ingestion-v1.2.0` reads Riot's official Data Dragon
  version catalog, ignores legacy non-semantic labels, selects the matching
  pinned version independently for each normalized match, and backfills a
  missing selected version when a duplicate match is refreshed.
- The local semantic UI now includes a 10/20/50 match-history route, a real
  profile refresh action, champion/role/platform specialist filters, the full
  localized champion catalog, profile icons, champion art, observed item paths
  and rune/stat-shard art. Data providers remain server-only and `no-store`.
- Owner setup and external service work is tracked in [OWNER_ACTIONS.md](OWNER_ACTIONS.md). No credential, service account or developer key was created or committed.

## Implemented in the first M4 preparation slice

- The second additive Drizzle migration adds application users, Auth.js sessions/verification tokens, roles, preferences, saved Riot-account relationships, saved matchups, privacy requests, and device registrations.
- Application accounts use opaque `usr_` IDs, privacy operations use opaque `prq_` IDs, emails are normalized, and account-owned rows cascade from the application user.
- A database ownership-evidence constraint rejects `owned` links unless evidence is `rso` with a verification timestamp; ordinary `saved`/`followed` links cannot imply ownership.
- The Auth.js adapter account table rejects every OAuth provider at the database layer in this slice. There is no RSO provider, client identifier, secret, environment switch, or ownership claim path.
- Next.js email authentication is lazy, server-only, disabled by default, requires complete safe configuration, uses database sessions, limits magic links to 15 minutes, and returns no-store `503 auth_unavailable` when disabled or misconfigured.
- `/v1/account`, account preference mutation, privacy-request submission, and Riot-ownership capability schemas are published through injected authorization/service boundaries. The runtime default is unauthenticated/unavailable and all responses are `no-store`.
- Migration tests prove saved-versus-owned separation, reject an unapproved OAuth identity, and enforce privacy-request idempotency. Auth configuration, RSO gate, account contracts, authorization, and identifier-leak behavior have focused tests.

## Implemented in the second M4 service slice

- `ACCOUNT_DATA_MODE` independently defaults to `disabled`; explicit `database` mode validates PostgreSQL and clean HTTPS web-origin configuration before constructing repositories or connection pools.
- The API resolves only one allowlisted Auth.js database-session cookie, rejects ambiguous/bearer authentication on this surface, checks session expiry plus active user lifecycle, and closes the pool with Fastify.
- Cookie-authenticated mutations require the exact configured web origin. Privacy submissions additionally require a bounded client idempotency key whose user/type/key scope is SHA-256 hashed before persistence.
- The database repository serves private account/preferences, synchronizes locale/timezone preferences, and implements list/save/remove operations for public players and matchups. Saved-player contracts expose only opaque player IDs and `saved`/`followed`; `owned` is impossible through these routes.
- Privacy submission atomically creates an opaque request and a `maintenance` job. Deletion submission immediately changes the user to `deletion_requested`, revokes every database session and active device, and prevents subsequent session resolution.
- A storage-independent worker workflow claims export/deletion jobs, avoids completed/concurrent duplicates, validates short-lived export metadata, orders purge before deletion completion, and remains unregistered until durable store/object-storage adapters exist.
- Generated OpenAPI/SDK now include account preferences, privacy idempotency, saved-player, and saved-matchup operations. Repository integration tests apply the real migrations and exercise session expiry, saved-content upserts, preference persistence, privacy replay, job creation, and deletion revocation.

## Implemented in the third M4 web slice

- `ACCOUNT_BFF_MODE` independently defaults to `disabled`; explicit `enabled` mode requires complete email-auth readiness plus a clean `SUMMONSTATS_API_BASE_URL`.
- The Next.js BFF exposes only the documented same-origin account route/method matrix, forwards exactly one valid Auth.js session cookie, preserves canonical origin evidence for mutations, accepts only bounded JSON, requires privacy idempotency, drops unrelated headers/cookies, disables caching, times out upstream work, and returns sanitized failures.
- `/en/account` and `/tr/account` provide localized preferences, saved-player, saved-matchup, export, and deletion controls only after a real authenticated account response. Disabled or rejected configuration is explicit and contains no fictional private data.
- The account header and copy distinguish saved public analytics from Riot-account ownership. No RSO action, provider, client identifier, secret, or ownership claim was added.
- Focused web tests cover BFF mode configuration, exact cookie/path/method/origin rules, bilingual fail-closed pages, and axe WCAG A/AA scans for both account routes.

## Implemented in the fourth M4 session/device slice

- Authenticated actors carry the validated database-session token only inside the API boundary. `POST /v1/account/logout` deletes that exact user/token row; the BFF expires only the corresponding host cookie after a successful upstream `204`.
- `GET /v1/account/devices` exposes only opaque device ID, display name, creation time, and nullable last-seen time for active devices. `DELETE /v1/account/devices/{deviceId}` can revoke only an active device owned by the authenticated application user; public-key hashes never cross the repository boundary.
- The bilingual account dashboard loads devices with the other private collections, renders an explicit future-pairing explanation, supports device revocation, and exposes current-session logout. Disabled BFF mode rejects both routes without setting a cookie.
- A storage-independent account mutation limiter applies a hashed subject to a 60-per-minute global budget plus stricter operation budgets. Atomic store errors become `503 account_rate_limit_unavailable`; exhaustion becomes `429` with bounded `Retry-After`. Logout is intentionally exempt so a user can revoke the current session during a budget-store outage.
- At the end of this slice no Redis adapter was registered in runtime, so preferences/privacy/saved-content/device mutations remained fail-closed in database mode; authenticated reads and logout had separate behavior. The following slice adds the adapter without changing the managed-evidence gate.
- Shared contracts, OpenAPI, and the generated SDK now include device list/revocation and logout operations. Unit, API contract, migration/repository, dashboard-loader, BFF allowlist, and production-server disabled-route checks cover the new boundaries.

## Implemented in the fifth M4 Redis budget slice

- `ACCOUNT_RATE_LIMIT_MODE` independently defaults to `disabled`; `redis` is accepted only with `ACCOUNT_DATA_MODE=database` and a valid `REDIS_URL`. Remote production endpoints require `rediss://`, while localhost development may use `redis://`.
- The API owns a lazy ioredis client, connects it before listening, disconnects after startup failure, and closes it with the database runtime. No module import opens a connection and no process-local fallback is selected.
- The Redis store validates the hashed budget-key shape, limit/window bounds, and Lua result before returning. Each fixed window uses one namespaced Lua `EVAL` to read the current count and TTL, admit/increment atomically, and assign or preserve expiry.
- The global and operation-specific budgets remain two ordered atomic calls. A later operation denial may conservatively consume the admitted global count; this is documented rather than misrepresented as a cross-key transaction.
- Fake-client unit and runtime tests cover URL/TLS validation, one-command invocation, malformed input/result rejection, normal close, and startup failure cleanup. No managed Redis instance was configured, so concurrent-window, expiry, restart, outage, abuse-load, and sanitized-telemetry evidence remains an activation gate.

## Implemented in the sixth M4 Redis evidence slice

- The limiter publishes a versioned provider-independent diagnostics event for each admitted, exhausted, or unavailable budget window. Its closed schema contains operation, global/operation scope, outcome, and bounded retry seconds only; no user ID, subject hash, Redis key/URL, session, request, or store error reaches the recorder.
- Recorder failure is caught and cannot allow, deny, or otherwise change a mutation. Unit tests cover sanitized allowed/exceeded/unavailable events and observer isolation.
- `pnpm test:redis` uses a dedicated Vitest configuration and fails when `TEST_REDIS_URL` is missing instead of silently skipping. The suite uses random namespaced keys, never flushes the selected database, and tests exactly bounded parallel admission, fixed-window expiry, client replacement with state preservation, and rejection after client closure.
- This workstation has no Redis server, Redis CLI, or Docker runtime. The command's missing-endpoint guard was verified, but the three real-service tests were not executed. Managed Redis execution, actual server restart/failover, multi-replica abuse load, expiry observation, and telemetry exporter/dashboard proof remain activation gates.

## Implemented in the seventh M4 durable privacy-job slice

- The third additive Drizzle migration gives every durable job an availability timestamp plus lease expiry and a 64-character lease-token hash, bounds attempts by maximum attempts, and indexes queue/status/availability. Any pre-existing unfenced running row is migrated to a safe retryable failure state before the lease constraint is installed.
- The PostgreSQL privacy-job repository claims only the request's matching maintenance job, increments attempts atomically, returns a random opaque lease token while storing only its domain-separated hash, reports active leases as busy, and recovers expired leases with a new token. Every completion/failure update requires the matching unexpired lease, so a stale worker cannot commit after replacement.
- Export completion stores validated short-lived artifact metadata; deletion completion marks the retained application-user row deleted only after the purge port returns. Retryable failures persist bounded exponential availability and safe error evidence; only attempt exhaustion atomically changes the request/job to failed/dead-lettered and creates one DLQ row.
- The worker composes the repository with separate artifact-builder and purge ports. It orders external effects before completion and reduces external exceptions to a fixed safe code plus error-class fingerprint without propagating the unsafe message. No BullMQ dispatcher/processor, object storage, purge/tombstone, suppression/rebuild, or DLQ replay adapter was activated.
- PGlite migration/repository tests cover hashed-token storage, active/busy claim behavior, stale lease recovery, old-token fencing, successful export/deletion completion, retry timing, and final DLQ persistence. Worker tests cover artifact/purge ordering, durable adapter composition, safe failure reduction, duplicate, busy, and terminal behavior.

## Implemented in the eighth M4 privacy outbox slice

- The fourth additive Drizzle migration adds independent dispatch attempts and availability, a separately hashed 5–300 second dispatch lease, safe dispatch errors, durable `dispatched_at`/BullMQ receipt fields, constraints, and an outbox query index. Dispatch exhaustion reuses the unique DLQ table without consuming execution attempts.
- The PostgreSQL outbox repository claims only queued `account.export`/`account.delete` maintenance jobs, recovers stale publishers, fences acknowledgements/failures by token hash and lease expiry, persists bounded retry backoff, and fails the privacy request only after dispatch attempts are exhausted.
- Prepared BullMQ enqueue accepts only a 64-character SHA-256 identity and always derives `ss-{idempotencyKey}`. The batch dispatcher publishes only opaque request ID plus method/job metadata, validates the exact receipt, records safe error-class fingerprints, and leaves post-publication acknowledgement errors visible for crash recovery rather than inventing another state.
- The publish-before-PostgreSQL-ack race is explicitly closed. An early consumer may claim only by presenting the matching durable delivery ID during the live dispatch lease; that claim atomically records the BullMQ receipt and clears the dispatch lease. A later dispatcher acknowledgement for the same fixed job ID is idempotent.
- PGlite tests cover execution gating before dispatch, active/stale publisher behavior, old-token rejection, early-consumer receipt recovery, idempotent later acknowledgement, retry timing, and terminal dispatch DLQ. Worker tests cover prepared identity, exact publish evidence, unsafe failure reduction, batch bounds, and post-publish acknowledgement failure behavior. No Redis connection or live loop/processor was activated.

## Implemented in the final local M4 closure slice

- The shared privacy package implements a versioned AES-256-GCM envelope over gzip export bytes, a rotation-capable server-side keyring, integrity/expiry validation, bounded private object keys, and a Supabase private-storage adapter that reduces remote errors to safe operation classes.
- Export processing builds an explicit versioned owner snapshot without session tokens, device key hashes, PUUIDs, or auth secrets; stores only encrypted bytes; records hash/size/key-version metadata; streams owner-authorized `application/gzip` downloads through the API/BFF with `no-store`/`nosniff`; and idempotently deletes expired objects before clearing their durable references.
- Account deletion deletes export objects before committing the database purge, removes sessions, verification tokens, devices, preferences, saved content, roles, identities, and ownership links, scrubs the retained application-user row, tombstones verified Riot subjects, deletes their direct Riot rows, schedules projection rebuilds, and writes one idempotent restricted audit event.
- The verified Riot deletion repository accepts only a precomputed restricted lookup hash plus verification reference, creates an opaque deletion request, writes suppression before purge, cascades current rank/platform identity facts, schedules a versioned rebuild, prevents duplicate subject requests, and completes only after successful rebuild evidence. It never accepts or exposes a raw PUUID.
- `PRIVACY_WORKER_MODE=live` now constructs separate Redis publisher/processor connections, a bounded BullMQ maintenance worker, the fenced outbox poller, periodic export cleanup, sanitized lifecycle events, periodic execution-lease heartbeat, and graceful shutdown. It remains disabled by default and rejects incomplete database, TLS Redis, private storage, keyring, interval, or concurrency configuration.
- Dead letters and Riot deletion requests have opaque public IDs. Replay is exposed through a schema-first admin mutation, requires an active database `admin` role plus session/origin/rate-budget checks, creates a new durable job, and records immutable reason/replay evidence. PGlite and unit tests cover authorization, duplicate replay, purge idempotency, suppression, rebuild completion, encryption tamper/expiry, storage failure reduction, runtime gating, and delivery validation.

## Implemented in local M5

- Connection-free `@summonstats/analysis` package with immutable method versions for benchmark percentile, deterministic threshold findings, experimental private Performance Score, repeated patterns, score trends, goal evaluation, weekly summaries, and calibration reports.
- Explicit allowlist of observable post-game metric keys mapped to the six documented score categories and higher/lower-is-better direction. There is no win, loss, rank, LP, hidden MMR, intent, or prohibited live-information input.
- Benchmark selection chooses the narrowest eligible fallback level and defaults to a 500 effective-sample minimum. Comparisons use 5th/95th percentile winsorization, retain the raw observation, invert lower-is-better metrics, disclose fallback, and return suppression rather than a fabricated percentile when evidence is invalid or sparse.
- Performance Score requires two confidence-qualified metrics in each available category, at least four categories, at most 30% missing base weight, and 500 effective observations for each contributing metric. Eligible category weights are transparently renormalized, confidence is separate, visibility is fixed to private, and the result carries explicit non-MMR/non-causal limitations.
- Repeated patterns count at most one rule/version/severity occurrence per match, require confidence `>=0.60`, retain raw counts, and disclose a 20-match half-life recency weight. Trends use deterministic least-squares slope across ordered matches; goals use declared 10/20/50-match rolling means; weekly summaries select structured strength/focus evidence without generating prose.
- `performance-calibration-v1.0.0` checks observation coverage, percentile-decile distortion, fallback rate, monotonicity, score bounds/suppression, and paired temporal stability. Passing fixtures prove the harness, not population validity.
- Migration `0008` adds hard-sampled benchmark snapshots plus private reports, structured findings, computed/suppressed scores, goals, and weekly summaries. Unique source windows make worker replay harmless; publication and every owner read/write require active unrevoked `rso` ownership evidence.
- The analytics worker generates threshold findings from eligible benchmark results, calculates score/weekly projections without AI, persists through the repository, and updates rolling goals from stored category snapshots. Its payload uses opaque references and no email, PUUID, raw Riot DTO, or credential.
- Authenticated `no-store` analysis/goal API routes, generated OpenAPI/SDK, exact BFF allowlist, and English/Turkish private account panel are implemented. The panel shows no fictional score and exposes the RSO/benchmark gate when unavailable; score and goal achievement are never client-writable.
- `account-export-v2` includes private reports/findings/evidence/scores/goals/weekly summaries, and account/Riot purge removes them. PGlite integration covers ownership rejection, idempotency, goal achievement, benchmark hard gates, export and purge.

## Implemented in local M6

- Provider-independent `@summonstats/ai` contracts and immutable request, response, prompt, fallback, provider-policy, job, and evaluation versions. The engine owns canonical input/cache hashes, in-flight collapse, timeout, output/cost ceilings, budget reservation/settlement, strict validation, and deterministic bilingual fallback.
- Canonical request policy accepts only one to eight confidence-qualified structured findings, bounded evidence/limitations, and allowlisted action references. It rejects arbitrary prompts, identity/user/Riot fields, PUUID/Riot ID markers, credentials, URLs, injection text, unsafe controls, and unbounded content.
- Response validation requires exact locale, finding/fact/action references, uncertainty, limitations, and grounded numbers. It rejects unknown fields, unsupported numbers, hidden MMR/Elo/server-strength claims, enemy cooldown/unseen-position content, personality profiling, URLs, and oversized output.
- A generic server-only HTTPS adapter permits exactly one configured endpoint, disallows redirects, bounds media type/body size, validates provider usage, and keeps bearer credentials out of contracts, persistence, jobs, cache subjects, UI, and logs.
- Migration `0009` adds private versioned explanation state with deduplication, bounded attempts, availability, hashed expiring lease tokens, provider/fallback/usage evidence, ownership/source lineage, and lifecycle constraints. Repository claim/completion/failure transitions recheck RSO-backed ownership, source finding confidence/hash, and token fencing.
- The AI worker receives only an opaque explanation ID, invokes the provider-independent engine, persists validated/fallback output, and durably retries or terminates with a safe fixed error. Runtime defaults to disabled and enabled modes require explicit locale/percentage rollout plus injected durable cache and budget adapters; HTTP additionally requires exact endpoint and privacy-review configuration.
- `POST /v1/account/analysis/explanations` accepts only report ID, one to eight finding IDs, locale, detail, and tone; returns `202`; and is protected by active session, exact origin, owner authorization, no-store, and distributed mutation budget. OpenAPI, generated SDK, exact BFF routing, and English/Turkish evidence-primary status/fallback UI are synchronized.
- `account-export-v3` explicitly includes structured explanation state and usage/version metadata without internal IDs, PUUID, prompt, or credential. Account/Riot purge cancels queued/running explanation jobs, clears leases, removes explanations, and preserves only minimized audit lineage.
- Golden/adversarial tests cover request redaction, injection and prohibited policy, exact response grounding, unsupported numbers/actions, HTTP boundary, cache/in-flight behavior, budgets/cost, fallback, evaluation metrics, ownership, deduplication, lease recovery/fencing, retries, contracts, BFF routing, export, and purge.

## Implemented in local M7 preparation

- `@summonstats/companion-core` normalizes only approved game mode/time/map and active-player level, own gold, health and resource values. Upstream Riot ID, summoner name, abilities, cooldown data and unknown fields are discarded from normalized state.
- Manual conditions are a closed self/team enum. Policy recursion rejects enemy/opponent/jungler, fog/unseen/hidden, cooldown/respawn, recall timer, location/position tracking and target concepts from normalized or relay state.
- Polling is an injected source port with a 1000–2000 ms bound, fixed safe unavailable error and end-plus-ten-minute transient cleanup. No localhost fetch implementation exists before review.
- Deterministic rules return zero to three safe/tempo/aggressive alternatives using own state and declared manual conditions; every output says the player decides and none selects a target or action.
- Relay deltas contain only sequence, freshness, game/self state and closed conditions. Pairing primitives require exactly 128 random bits, a five-minute TTL, hash-only storage and single-use consumption; no database/API/credential issuance exists yet.
- `apps/companion` is a responsive English/Turkish Vite review fixture. CSP sets `connect-src 'none'`; runtime permits only `review_fixture` and fixes Game Client, relay, pairing, Tauri and distribution false. In-app browser verification covered localization, condition interaction, zero/three-option states, prohibited visible content and clean console.
- `GET /v1/system/companion-capability` and generated SDK expose only the fixed review state and two proposed official subset endpoints; they cannot activate the companion.

## Implemented in local M8 preparation

- `@summonstats/expansion` maps all 16 supported platforms to regional clusters and explicit Wave 1/2/3 while fixing every catalogue entry `configured_disabled`.
- Activation evaluation requires Riot approval/production key, platform route contract, rate budget, deletion drill, monitoring, current policy review and prior-wave operational review. It reports eligibility only and never mutates rollout state.
- The commercial catalogue preserves a five-feature meaningful free tier and fixes Plus disabled. Eligibility additionally requires Approved/Acknowledged status, feature audit, transformative-content, billing-security and legal/refund evidence; no price, checkout, entitlement or billing dependency exists.
- Verified-profile evaluation is manual-only and requires Riot audit, reviewer RBAC, evidence retention, appeal/revocation, consent/public copy and automated identity matching disabled. No profile claim or evidence storage is implemented.
- The analytics-store evaluator retains PostgreSQL unless the latest two optimized monthly measurement reviews both miss SLO, and even then reports reconsideration without selecting/provisioning a vendor.
- `GET /v1/system/expansion-capabilities`, OpenAPI and generated SDK publish only configured-disabled region, disabled verification/monetization and deferred-store states.

## Validation completed

Run from the repository root on 2026-07-14:

```powershell
pnpm docs:lint
pnpm docs:links
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm test:a11y
pnpm test:visual
pnpm format:check
pnpm build
```

All passed. The documentation checks validated 20 required files and 38 local links. Vitest executed five tests. Playwright executed 14 production-server checks across critical flows, axe WCAG A/AA rules, keyboard navigation, and three reviewed visual baselines. Next.js generated English and Turkish static surfaces and compiled all dynamic demo routes.

Focused M2 checks run on 2026-07-15 passed 18 tests across API contracts, public schemas, and Riot routing/rate-limit behavior.

The final 2026-07-15 workspace validation ran:

```powershell
pnpm docs:lint
pnpm docs:links
pnpm format:check
pnpm lint
pnpm typecheck
pnpm api:generated:check
pnpm db:check
pnpm test:contract
pnpm test:api-client
pnpm test:database
pnpm test:riot
pnpm test:worker
pnpm test
pnpm build
pnpm test:browser
```

All passed. The final workspace suite executed 43 Vitest checks, including five database URL/migration/constraint tests and six worker configuration/idempotency/DLQ tests. Drizzle migration consistency, the 10-package lint/type/build graph, and the production Next.js build passed. Playwright executed 14 bilingual flow, axe accessibility, keyboard, responsive, and visual-regression checks. Generated drift validation confirmed that the live Fastify document, committed OpenAPI artifact, pinned generator/configuration, and generated SDK are synchronized.

The M4 preparation validation on 2026-07-15 reran documentation structure/link checks, formatting, lint, typecheck, OpenAPI/generated-client drift, Drizzle migration consistency, the full unit/contract/integration suite, production build, and production-server browser suite. All passed after exposing the shared platform module as an explicit workspace package subpath for the Next.js server route. Vitest executed 53 checks, including 12 API contracts, seven database checks, nine web configuration/gate checks, and the existing worker/Riot/statistical/client suites. Playwright again executed 14 bilingual, accessibility, keyboard, responsive, and visual-regression checks. The Next.js build includes the disabled-by-default Auth.js handler and public nonsecret auth-status route.

The second M4 service validation on 2026-07-15 reran the same complete command set after regenerating OpenAPI/SDK. All passed: 68 Vitest checks covered 20 API/account configuration and contract cases, eight migration/repository cases, nine worker cases, eight shared-contract cases, two generated-client cases, and the existing web/Riot/statistical suites. Drizzle history and generated API drift were clean, the 10-package production build passed with the account repository transitively present in the Next.js auth route, and all 14 Playwright checks passed again. No managed service, transactional email, export object store, privacy dispatcher, or RSO credential was configured during validation.

The third M4 web validation on 2026-07-15 reran documentation structure/link/format checks, the 10-package lint/type/build graph, OpenAPI/generated-client and Drizzle drift checks, the complete unit/contract/integration suite, and the production-server browser suite. All passed: 72 Vitest checks include four BFF configuration/cookie/path/origin cases, and 18 Playwright checks include bilingual fail-closed account pages plus axe WCAG A/AA scans for both locales. The production build includes dynamic `/[locale]/account` and `/api/account/[[...path]]` routes. No managed service, email sender, account session, private fixture, RSO credential, or privacy completion adapter was activated during validation.

The fourth M4 session/device validation on 2026-07-15 reran the complete documentation, formatting, lint, type, generated API, Drizzle, unit/contract/integration, production build, and browser command set. All passed: 81 Vitest checks cover the new distributed-budget policy/error evidence, exact-session logout, active-device projection/revocation, dashboard private-collection loader, cookie expiry, and generated contracts; 19 Playwright checks include disabled logout/device BFF calls with no cookie mutation. The 10-package production build and dynamic account/BFF routes remain clean. At that validation no Redis adapter, managed account service, companion pairing credential, private fixture, RSO credential, or privacy completion adapter was activated.

The fifth M4 Redis budget validation on 2026-07-15 reran documentation structure/link/format checks, the 10-package lint/type/build graph, OpenAPI/generated-client and Drizzle drift checks, the complete unit/contract/integration suite, and the production-server browser suite. All passed: 87 Vitest checks include 32 API cases covering Redis URL/TLS rules, atomic Lua invocation, malformed key/policy/result rejection, runtime mode validation, normal lifecycle, and startup failure cleanup; all 19 Playwright checks passed unchanged. No Redis endpoint or credential was configured and no live Redis integration test ran, so managed concurrency, expiry, restart, outage, abuse-load, and telemetry evidence remains open.

The sixth M4 Redis evidence validation on 2026-07-15 reran documentation structure/link/format checks, the 10-package lint/type/build graph, OpenAPI/generated-client and Drizzle drift checks, the deterministic unit/contract/integration suite, and the production-server browser suite. All passed: 89 Vitest checks include 34 API cases with sanitized outcome-schema and observer-failure isolation coverage; all 19 Playwright checks passed unchanged. `pnpm test:redis` was also invoked without `TEST_REDIS_URL` and failed at suite import with the required configuration error, proving that missing real-service evidence cannot be reported as a skip or pass. The three real Redis cases remain unexecuted because this workstation has no Redis server, Redis CLI, Docker runtime, or configured endpoint.

The seventh M4 durable privacy-job validation on 2026-07-15 reran documentation structure/link/format checks, the 10-package lint/type/build graph, OpenAPI/generated-client and Drizzle drift checks, all migrations against PGlite, the complete deterministic suite, and the production-server browser suite. All passed: 95 Vitest checks include 11 database cases and 12 worker cases covering the new migration, lease hashing/fencing, stale recovery, retry/DLQ state, external-effect ordering, durable adapter composition, and safe failure evidence; all 19 Playwright checks passed unchanged. No managed PostgreSQL/Redis, BullMQ privacy dispatcher/processor, object store, purge/tombstone/suppression adapter, or DLQ replay path was configured or activated.

The eighth M4 privacy-outbox validation on 2026-07-15 reran documentation structure/link/format checks, the 10-package lint/type/build graph, OpenAPI/generated-client and Drizzle drift checks, all migrations against PGlite, the complete deterministic suite, and the production-server browser suite. All passed: 102 Vitest checks include 14 database cases and 16 worker cases covering independent dispatch leases, stale publisher recovery, fixed BullMQ identity, publish-before-ack recovery, execution gating, dispatch retry/DLQ state, and sanitized publication failures; all 19 Playwright checks passed unchanged. The first parallel browser attempt collided with the separately running Next.js build lock; the required standalone rerun passed all 19 checks. No managed PostgreSQL/Redis, live BullMQ dispatch loop/processor, object store, purge/tombstone/suppression adapter, or DLQ replay path was configured or activated.

The final local M4 closure validation on 2026-07-15 reran documentation structure/link/format checks, the 11-package lint/type/build scope, OpenAPI/generated-client and eight-migration Drizzle drift checks, every deterministic unit/contract/integration suite, and the production-server browser suite. All passed: 124 Vitest checks include 20 database, 22 worker, six shared-privacy, 38 API, and 15 web cases; all 19 Playwright flow, accessibility, keyboard, responsive, and visual checks passed. The production build includes the authenticated encrypted-export path and keeps the live privacy runtime disabled by default. No managed PostgreSQL/Redis/object-storage service, transactional-email sender, deployed restart/restore drill, or approved RSO provider was configured during validation; those external activation gates remain open, and `pnpm test:redis` still requires an isolated owner-provided `TEST_REDIS_URL`.

The first M5 statistical-slice validation on 2026-07-16 passed documentation structure (20 files), 38 local links, formatting, OpenAPI/generated-client drift, eight-migration Drizzle history, the 12-package lint/type/build scope, and the complete deterministic workspace suite. Vitest executed 141 checks, including 17 new analysis cases; focused `pnpm test:stats` executed those 17 plus the three Specialist Score cases. No API/web/database/worker module imports the new package, so no personal-analysis browser surface was created or represented as tested. Population calibration, normalized-fact integration, persistence/privacy lineage, verified-owner authorization, historical backtests, and private bilingual UX/a11y evidence remain open M5 gates.

The final local M5 closure validation on 2026-07-16 passed documentation structure (20 required files), all 38 local links, formatting, lint, typecheck, generated OpenAPI/SDK drift, nine-migration Drizzle history, the complete 12-package deterministic suite, production build, and production-server browser suite. Vitest executed 155 checks: 23 analysis, 24 worker, 23 database, 40 API, 15 web, 10 shared-contract, and 20 remaining package checks. All 19 Playwright flow, fail-closed account, bilingual, axe WCAG A/AA, keyboard, responsive, and visual checks passed. The enabled owner-analysis browser path was not—and cannot honestly be—executed without approved/configured RSO and managed sessions; synthetic calibration is not production validity. Representative normalized cohorts, independent statistical/historical/time-split review, managed restart/restore/telemetry, and enabled private-flow assistive-technology evidence remain activation gates.

The local M6 closure validation on 2026-07-16 passed documentation structure (20 required files), all 38 local links, formatting, lint, typecheck, synchronized OpenAPI/generated SDK, ten-migration Drizzle history, the complete 13-package deterministic scope, production build, and production-server browser suite. Vitest executed 194 checks: 30 AI, 26 database, 30 worker, 40 API, 15 web, 10 shared-contract, 23 analysis, and 20 remaining package checks. All 19 Playwright bilingual flow, fail-closed account, axe WCAG A/AA, keyboard, responsive, and visual checks passed. The enabled owner-analysis/AI browser path was not—and cannot honestly be—executed without approved/configured RSO, normalized findings, managed sessions/cache/budget, and a reviewed provider. Real-provider English/Turkish grounding, privacy/retention/cost, product-audit, multi-replica outage/restart, kill-switch, and enabled private-flow assistive-technology evidence remain activation gates.

The local M7/M8 preparation validation on 2026-07-16 passed documentation structure (20 required files), all 38 local links, formatting, lint, typecheck, synchronized OpenAPI/generated SDK, ten-migration Drizzle history, the complete 16-package deterministic scope, production builds, and the production-server browser suite. Vitest executed 228 checks, including 16 companion-core, three companion-runtime, 13 expansion, 12 shared-contract, 40 API, 26 database, 30 worker, 30 AI, 23 analysis, 15 web, and 20 remaining package checks. All 19 Playwright bilingual flow, fail-closed account, axe WCAG A/AA, keyboard, responsive, and visual checks passed. The companion Vite build produced a 9.71 kB JavaScript and 2.67 kB CSS review artifact; direct browser inspection also verified English/Turkish switching, zero/two/three-option states, disconnected/fixture disclosure, prohibited-copy absence, and a clean console. No Riot endpoint, native Tauri bridge, relay, persistent pairing, additional region, verified claim, price, payment, entitlement, or alternate analytics store was enabled. Exact Riot review, native Windows security/signing and M8 operational/approval/measurement evidence remain exit gates.

The local developer-key implementation validation on 2026-07-16 passed documentation structure (20 required files), all 43 local links, formatting, lint, typecheck, synchronized OpenAPI/generated SDK, eleven-migration Drizzle history, database drift checks, the complete 17-package build, and the production-server browser suite. Vitest executed 272 checks: 46 API, 36 worker, 32 database, 30 AI, 23 analysis, 21 Riot client, 16 companion core, 16 web, 15 contracts, 13 expansion, 10 privacy, six ingestion, three OTP, three companion and two generated-client checks. All 19 Playwright bilingual flow, fail-closed account, axe WCAG A/AA, keyboard, responsive and visual checks passed. The build includes the production-forbidden `/local/{locale}` search/status/player/match routes. No developer key, local PostgreSQL/Redis endpoint, player request or Riot payload was supplied during validation; the first private real-service run remains an owner action and must not record identifiers or secrets.

The first private local-service smoke on 2026-07-16 applied all eleven migrations to owner-provided local PostgreSQL, confirmed loopback Redis and PostgreSQL reachability, received `status: ok` with `dataMode: local_development` from the API, and rendered `/local/tr` with its queue-420/no-fixture disclosure. Redis reported two queue-namespace keys and one blocking BullMQ worker. A single fake-account ACCOUNT-V1 request returned `404` instead of an authentication rejection, proving the configured developer credential reached Riot without exposing it. The Redis double-connect failure discovered on first startup was fixed by assigning connection ownership to BullMQ and independently connecting only the rate-budget client; two lifecycle regression tests were added. The complete workspace suite then passed 274 checks, including 47 API and 37 worker checks. No real player identifier or Riot response payload was retained by this smoke; one owner-selected end-to-end player refresh remains the final private M2 data-path proof.

The owner-selected private M2 data-path proof on 2026-07-16 initially exposed two current-contract mismatches: SUMMONER-V4 returned PUUID/profile metadata without an encrypted summoner ID, and CHAMPION-MASTERY-V4 included mastery level 14 while both application and database validation capped the level at 10. The ingestion path now uses SUMMONER-V4 and LEAGUE-V4 by PUUID, leaves legacy summoner columns nullable, accepts non-negative mastery levels and applies migration `0012`. That correction introduced `riot-ingestion-v1.1.0`; per-match Data Dragon selection later advanced the current method to `riot-ingestion-v1.2.0`. Focused Riot/ingestion/database/worker checks passed, the corrected durable job succeeded, and sanitized reads proved a fresh opaque player, 20 queue-420 matches, 10 participants in match detail, 158 mastery rows, 200 normalized participants, 17,004 timeline events, 200 item paths, 155 champion-role aggregates, and 198 matchup aggregates. Zero Specialist projections is expected because eligibility is gated; no restricted identifier or secret was printed or committed.

A deliberate back-to-back private refresh then confirmed the conservative Redis budget boundary: the second job received `RiotBudgetExceededError` and the old short exponential policy consumed all attempts before the 120-second window reopened. Local Riot deliveries now select a tested `riot-aware` BullMQ backoff that uses the bounded distributed retry delay plus a 250 ms margin and falls back to capped exponential delay for other errors. This is deterministic worker behavior, not managed multi-replica/load evidence.

The final compatibility validation on 2026-07-16 passed the 20-file documentation structure, all 43 local links, repository formatting, OpenAPI/generated-SDK drift, thirteen-migration Drizzle history, the complete 17-package lint/typecheck graph, and all 275 deterministic workspace tests. The active local web/API/worker processes were intentionally kept running, so a concurrent Next.js production build/browser run was not repeated against the same `.next` directory; web code was unchanged and its 16 unit tests/typecheck/lint passed.

The FE-3 through FE-8 closure validation on 2026-07-16 passed the 31-file
documentation structure, all 90 local links, repository formatting, OpenAPI and
generated-SDK drift, thirteen-migration Drizzle history, the complete
18-package lint/typecheck/build scope, and 294 deterministic workspace tests.
The production Next.js build generated 37 pages and exposed the complete
semantic public/account/local route matrix without `/__design` or `/admin`.
The combined production-server browser run passed 35 checks: 11 bilingual and
gate E2E tests, 16 axe/keyboard accessibility tests, six reviewed visual
baselines, and two mobile/desktop media-budget tests proving that no MP4/WebM
request is made. In-app browser inspection additionally verified the active
font/token layers, EN/TR document language, desktop/mobile overflow, mobile menu
interaction, restricted-identifier absence, account fail-closed state, local
disclosure, capability gates, and a clean console. The logo/poster remains
`review_only`; public activation, legal review, screen-reader review, missing
backend/admin contracts, Riot approval and native companion work remain gates.

The local semantic analytics extension on 2026-07-16 added pinned champion
discovery and schema-validated champion-role, matchup, specialist-board and
specialist-profile routes under `/local/{locale}`. Demo and local presenters are
shared only after typed view-model mapping; their providers and navigation stay
separate, and API/configuration failure renders a localized safe code instead
of fixtures or raw upstream details. Final validation passed repository format,
31-document structure, 90 local links, the complete 18-package
lint/build/typecheck scope, and 297 deterministic tests. The Next.js production
build generated 37
pages and the complete browser run passed 41 checks: 13 E2E, 20 axe/keyboard,
six visual and two media-budget tests. In-app browser inspection separately
proved EN matchup navigation, the no-fallback unavailable state and the TR
local specialist disclosure. The owner-provided API, PostgreSQL and Redis
listeners were not running during this validation, so populated aggregate and
board rendering remains covered by validated contracts/unit fixtures rather
than a claimed live-service browser pass.

## Latest local MVP verification — 2026-07-16

- Replayed the owner-selected private Riot ID through the loopback API and
  BullMQ worker without printing or committing the identifier or key. The
  request succeeded and produced a fresh opaque player with 20 queue-420
  matches.
- A version-backfill refresh succeeded under `riot-ingestion-v1.2.0`: all 20
  matches now carry a selected Data Dragon version across four observed patch
  versions.
- Server render inspection found 64 official Data Dragon asset references on
  the real profile and 223 on a real match detail, including item, rune and
  champion assets. In-app browser review confirmed the profile, match rows,
  participant builds, purchase path and rune art.
- Focused validation passed static-data/contracts/database/worker lint and
  typecheck, 93 focused data/worker tests, web lint/typecheck, 30 web tests and
  the 37-page Next.js production build. The complete 18-package workspace test
  and typecheck graphs also pass. Three pre-existing date-bound test clocks were
  moved to deterministic future fixtures after the real clock passed their
  hard-coded expiry.
- Public activation is unchanged: developer-key mode remains loopback-only,
  production-forbidden and visibly disclosed. A production key, managed
  infrastructure, monitoring and Riot product approval remain required.

## Player-focused match verification — 2026-07-17

- Extended the match-summary contract and generated SDK with normalized
  `creepScore`; the PostgreSQL read repository now returns the stored value
  instead of the frontend rendering an unavailable placeholder.
- Added an optional opaque `playerId` context to semantic match links. The
  match-detail provider validates the query shape, resolves only a matching
  opaque participant association, and falls back safely without exposing a
  PUUID or upstream match identity.
- Real loopback API and browser verification agreed on the same first match:
  Nami, loss, `2 / 10 / 24`, `46 CS`. The detail page also returned to the
  correct local player profile and rendered that participant's purchase path
  and runes.
- Browser inspection exposed duplicate React keys when the same item was
  purchased more than once in one second. Purchase rows now include their
  normalized sequence position; a reload produced no new console errors.
- Focused contract, database, API-client and web tests pass, including 33 web
  tests and a regression test proving that an explicitly linked losing player
  is selected instead of the first winner. Public activation gates are
  unchanged.
- The local champion directory now gives every champion in the pinned Data
  Dragon catalog a role-selection hub instead of limiting navigation to the
  eight demo-curated champions. Valid champion/role and matchup combinations
  with no stored aggregate render an explicit insufficient-sample state rather
  than a 404 or invented metric.
- Live browser verification opened Nami/support from the directory and the
  Nami/support/Mel matchup from PostgreSQL-backed aggregates. Champion-role
  headings now disclose the actual `LOCAL_OBSERVED`, patch and region cohort;
  the former hard-coded `MASTER+` label was removed from local data.
- A valid non-production loopback `LOCAL_RIOT_WEB_MODE=enabled`
  configuration now redirects the localized homepage (`/en` or `/tr`) to the
  matching `/local/{locale}` real-data entry point. This prevents an owner
  testing locally from accidentally submitting their Riot ID to the isolated
  demo-only search. Invalid, disabled and production configurations keep the
  redirect off and remain fail-closed.

## Active M1 work

- Capture a clean GitHub Actions report after the repository has an initial commit and push.
- Complete a manual screen-reader pass for the critical English and Turkish flows.
- Complete the real Terms, Privacy, deletion-contact, and product-registration copy with owner/legal review.
- Configure a domain and Vercel preview after the owner selects accounts and deployment scope.
- Prepare and submit the Riot production-key application against the reviewed prototype.

## Frontend closure audit — 2026-07-17

- Re-audited every frontend master-plan identifier against the active route,
  component, provider and test trees. The canonical result is
  `docs/frontend/CLOSURE_MATRIX.md`; baseline evidence remains preserved in
  `docs/frontend/AUDIT.md`.
- Completed the explicit F01/F02 inventory with native icon/search/choice/
  popover/drawer/table primitives and presentation-only asset/rank/role/data/
  freshness/match/build/rune/evidence/video/versus recipes. UI validation now
  covers five files and eleven tests.
- Completed localized P14 maintenance, suppression, policy-disabled and global
  error boundaries. Player/history/specialist empty states, match related links,
  role/confidence/source labels and public player/matchup save actions were
  aligned with the approved page specifications.
- Account presentation now derives disabled/misconfigured/signed-out/rate/
  ready states from the exact same-origin BFF response rather than hiding child
  routes from server presentation configuration. Application code still has no
  private fixture provider; account-ready Playwright uses an intercepted typed
  response. Origin, cookie, no-store, allowlist, RSO and privacy gates are
  unchanged.
- Added the 12 numbered page specifications, active design profile, visual
  decision record, deferred-idea register and current closure matrix. The
  privacy page accurately records that progress/download-ready/expired states
  cannot be implemented until a privacy-request status read contract exists.
- The final production-server frontend run passed all 54 Playwright checks:
  bilingual demo/local/account/system flows, 22 axe and keyboard checks, seven
  responsive widths from 360 through 1440 pixels, two media-budget checks and
  12 reviewed visual baselines. The run also verifies a localized HTTP 404,
  missing Data Dragon art fallback and mocked-network account-ready state.
- External gates remain: manual EN/TR screen-reader and browser-zoom review,
  media rights, final legal copy, public production key/provider, managed
  account sessions/RSO, admin contracts and Riot-reviewed native companion.

## Active M2 work

- Repeat the sanitized Wave 1 proof on KR, TR1, and NA1 only when needed for routing evidence; the first EUW1 owner-selected data-path proof is complete.
- Add a managed KMS keyring adapter and production private-object-store adapter; local environment parsing intentionally supports only one active encryption version.
- Add audited operator replay for generic Riot DLQ entries plus publish-before-ack outbox recovery and process-kill/restart race evidence; privacy jobs already have the stronger reviewed replay path.
- Calibrate configured Redis windows from the approved key's current response headers and add real Redis multi-process evidence without recording key or player identifiers.
- Add raw-object lifecycle cleanup/orphan reconciliation and managed restore/deletion drills.

## Active M3 work

- Keep release activation blocked until the product is registered/audited and a production API key is approved.
- Keep `/local/*` loopback-only; localized 404, rate-limit,
  upstream-unavailable, contract-mismatch and generic fail-closed states are
  implemented. Add distinct expired-development-key guidance after the next
  live expiry response is captured without recording credentials.
- Add limited public deterministic findings only after reviewed rules and representative normalized data exist.
- Add identifier-free dashboards for Riot budgets, queue lag, freshness, source failures and DLQ before any public activation.

## Active M4 work

- Provision a reviewed transactional-email sender and managed PostgreSQL environment before selecting `AUTH_MODE=email`.
- Prove the BFF-to-API session path with a managed database, transactional email, deployed HTTPS origins, and full CSRF/load/observability evidence before activation.
- Run `pnpm test:redis` with an isolated `TEST_REDIS_URL`, then add managed server restart/failover, multi-replica load, and diagnostics exporter/dashboard evidence before activation.
- Configure the implemented privacy worker against isolated managed PostgreSQL/Redis/private Supabase storage and a generated keyring; then prove publish/ack crash recovery, worker/Redis restart, lifecycle expiry, key rotation, database restore, deletion backlog, and object-store outage behavior with reviewed dashboards and runbook evidence.
- Keep RSO provider and ownership claims disabled until separate Riot approval and then implement only the approved flow with a new security/migration review.

## Active M5 work

- Keep raw Riot DTOs outside analysis and add reviewed deterministic M5 rules only after representative normalized cohorts, not from the single private smoke account.
- Obtain RSO approval, implement the separately reviewed ownership flow, and exercise the existing owner-only repository/API/UI against deployed sessions. Saved players and email authentication remain insufficient.
- Run the implemented calibration harness on representative production-sized, patch/role/rank/region-stratified time splits; add Monte Carlo cohort analysis, category correlation/sensitivity, leakage checks, historical/patch-transition backtests, and independent human/statistical sign-off.
- Capture enabled private-flow browser, WCAG 2.2 AA, screen-reader, authorization-race, managed restart/restore, telemetry and feature-kill-switch evidence in English and Turkish.
- Keep all personal scoring inactive until normalized inputs, production-size eligible cohorts, verified ownership, review thresholds, privacy lifecycle, and feature-flag approval are complete.

## Active M6 work

- Keep `AI_EXPLANATION_MODE=disabled` until approved RSO-backed ownership and normalized, validated M5 findings are available; demo/public fixtures never feed the provider path.
- Complete independent legal/privacy/security review of the selected provider, including no-training/no-retention controls, data region, subprocessors, abuse logging, deletion/export behavior, credentials, endpoint/model allowlist, and cost terms.
- Implement and exercise managed durable cache and per-request/subject-day/global-month budget adapters across worker replicas; prove outage, restart, concurrency, kill-switch, cost-cap, and identifier-free telemetry behavior.
- Run the real provider against reviewed English/Turkish golden and adversarial corpora, human grounding/usefulness/calibration rubrics, retention inspection, cost/latency targets, and model/version change gates.
- Submit the exact output feature inventory for current Riot product audit and capture deployed bilingual WCAG 2.2 AA, screen-reader, fallback, authorization-race, and evidence-primary UX proof before rollout above zero percent.

## Active M7 work

- Submit the exact proposed `/liveclientdata/gamestats` and `/liveclientdata/activeplayer` fields, one-second polling, manual-condition enum, alternative examples, relay schema, retention and user flow through the Riot Developer Portal; record written audit outcome before native implementation.
- Install and pin reviewed Rust stable MSVC and Tauri 2 prerequisites only after review; implement a minimal capability-allowlisted native adapter with Riot root-certificate validation, no LCU, no broad filesystem/shell/network permission and no ignored TLS errors in production.
- Design and review persistent pairing/device/session schemas, WebSocket namespace, Windows Credential Manager storage, Redis TTL, revocation, kill switch and privacy/export/deletion lineage before enabling any relay or ticket endpoint.
- Obtain a Windows signing certificate and complete Windows version, sleep/resume, offline, update-signature/rollback, Vanguard compatibility, traffic-capture, permission-audit and assistive-technology evidence before distribution.

## Active M8 work

- Complete Wave 1 real ingestion and operational review before considering any Wave 2 platform; run each platform's current routing, rate/load, data quality, deletion/suppression, monitoring and localized UX checklist separately.
- Submit regional expansion, named verified-profile workflow and exact commercial feature/free-tier inventory for Riot audit; never infer real-world identity or accept a paid entitlement before approval.
- Before verified profiles, design manual reviewer RBAC, consent, evidence minimization/encryption/retention, conflicts, appeal/revocation, public wording, export/deletion and audit tests.
- Before monetization, publish reviewed pricing/terms/refund/tax/support material, implement billing security/idempotency/webhook/entitlement/deletion tests, and preserve the declared meaningful free tier.
- Collect at least two comparable optimized monthly PostgreSQL SLO reviews before reconsidering an analytics store; record measured query/storage/lag evidence and a separate architecture decision before any migration.

## Current external needs

- Owner domain is acquired; DNS hardening, Vercel connection and non-public review deployment remain.
- Supabase, Railway, Sentry, and PostHog accounts before M2/M3 integration.
- Current Riot developer key plus local PostgreSQL/Redis for the first private M2 run; follow [OWNER_ACTIONS.md](OWNER_ACTIONS.md) and never send the key through Git or chat.
- Riot product registration and production key before M3.
- Transactional-email sender/domain and managed database before enabling M4 sign-in.
- RSO approval before verified ownership links in M4.
- Reviewed AI provider credentials/data controls plus managed durable cache/budget services before M6 external generation.
- Exact Riot live-feature audit, Rust/MSVC/Tauri prerequisites, managed relay/device services and a Windows code-signing certificate before native M7.
- Wave 1 operational evidence, regional/verified/commercial Riot audits, reviewer/billing/legal infrastructure and measured PostgreSQL reviews before M8 activation.

## Update protocol

After every implementation session, update milestone status, completed validation commands, active blockers, schema/method versions, deployment state, and links to new decisions. Do not mark a milestone complete while tests, policy gates, credentials, or external approvals remain outstanding.
