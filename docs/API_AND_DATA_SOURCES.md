# API and Data Sources

Status: Approved source plan; credential-free public/account/private contracts plus disabled M7/M8 capability contracts implemented

Verified: 2026-07-14; implementation revalidation: 2026-07-16

## Source hierarchy

1. Official Riot API reference and League documentation.
2. Official Riot policies, API terms, Data Dragon, and documented local Game Client interfaces.
3. Internally normalized facts computed deterministically from stored official payloads.
4. Versioned human-authored taxonomies/guides, clearly labeled.
5. AI explanation of validated structured findings only.

Community endpoints, scraped tracker data, screen capture, OCR, process memory, packet interception, and invented fields are not production sources.

## External endpoint plan

| Service             | Route type        | Planned use                                                              | Storage/output                                |
| ------------------- | ----------------- | ------------------------------------------------------------------------ | --------------------------------------------- |
| ACCOUNT-V1          | Regional          | Resolve Riot ID to PUUID; refresh current Riot ID                        | Current identity only                         |
| SUMMONER-V4         | Platform          | Read current profile metadata from PUUID                                 | Platform account                              |
| LEAGUE-V4           | Platform          | Read current entries by PUUID; support approved discovery separately     | Rank snapshots and discovery seeds            |
| CHAMPION-MASTERY-V4 | Platform          | Champion mastery for player profiles                                     | Mastery snapshots                             |
| MATCH-V5 IDs        | Regional          | Ranked Solo/Duo match identifiers by PUUID and time window               | Deduplicated ingestion references             |
| MATCH-V5 match      | Regional          | Match metadata and participant results                                   | Raw object plus normalized match/participants |
| MATCH-V5 timeline   | Regional          | Frames/events for purchase, combat, objective, economy, and vision facts | Raw object plus normalized timeline facts     |
| Data Dragon         | Global static CDN | Champion/item/rune/spell/profile assets and localized static data        | Version manifest and CDN references           |
| Live Client Data    | Local game client | Deferred companion; approved subset polling during active match          | Ephemeral minimized live state                |

Spectator-v5, League Client API, custom-match queues, and Arena analytics are outside the MVP.

Official basis: endpoint families, route types, Data Dragon behavior, and local client documentation come from [Riot League documentation](https://developer.riotgames.com/docs/lol) and the [official API reference](https://developer.riotgames.com/apis), reverified 2026-07-16, classification **confirmed/documented but changeable**, revalidate before every private run, release, and on deprecation/patch notices. The endpoint registry now encodes the reviewed ACCOUNT-V1, SUMMONER-V4, LEAGUE-V4, CHAMPION-MASTERY-V4 and MATCH-V5 method/path/route templates; strict unknown-field-dropping normalizers remain the DTO boundary and contract evidence must be refreshed during the first developer-key run.

Live compatibility evidence on 2026-07-16 confirmed that current SUMMONER-V4 by-PUUID responses contain PUUID plus profile metadata but no encrypted summoner ID, LEAGUE-V4 supports entries by PUUID, and Champion Mastery levels can exceed the legacy level-10 assumption. SummonStats therefore uses PUUID end to end for current Summoner/League/Mastery calls, treats old platform-summoner columns as nullable legacy compatibility only, and validates mastery level as a non-negative integer without inventing an upper bound. Official sources: [SUMMONER-V4 by PUUID](https://developer.riotgames.com/apis#summoner-v4/GET_getByPUUID), [LEAGUE-V4 entries by PUUID](https://developer.riotgames.com/apis#league-v4/GET_getLeagueEntriesByPUUID), and [CHAMPION-MASTERY-V4](https://developer.riotgames.com/apis#champion-mastery-v4/GET_getAllChampionMasteries), verified 2026-07-16, classification **confirmed endpoint availability / observed current DTO compatibility**, revalidate before every private or public release, when the official API reference changes, or when a live contract test detects field/path drift.

The first sanitized owner-selected snapshot is summarized in [Local Riot API Data Report](LOCAL_RIOT_API_DATA_REPORT.md). It deliberately excludes Riot ID, PUUID, upstream match IDs, credentials and raw response bodies.

## Routing model

| Platform | Product label                | Regional cluster | Rollout                                                   |
| -------- | ---------------------------- | ---------------- | --------------------------------------------------------- |
| BR1      | Brazil                       | AMERICAS         | Wave 2                                                    |
| EUN1     | EUNE                         | EUROPE           | Wave 2                                                    |
| EUW1     | EUW                          | EUROPE           | Wave 1                                                    |
| JP1      | Japan                        | ASIA             | Wave 2                                                    |
| KR       | Korea                        | ASIA             | Wave 1                                                    |
| LA1      | LAN                          | AMERICAS         | Wave 2                                                    |
| LA2      | LAS                          | AMERICAS         | Wave 2                                                    |
| NA1      | North America                | AMERICAS         | Wave 1                                                    |
| OC1      | Oceania                      | SEA              | Wave 2, route contract must be verified before enablement |
| TR1      | Turkey                       | EUROPE           | Wave 1                                                    |
| RU       | Russia                       | EUROPE           | Wave 3/policy and operational review                      |
| PH2      | Philippines                  | SEA              | Wave 3                                                    |
| SG2      | Singapore/Malaysia/Indonesia | SEA              | Wave 3                                                    |
| TH2      | Thailand                     | SEA              | Wave 3                                                    |
| TW2      | Taiwan/Hong Kong/Macau       | SEA              | Wave 3                                                    |
| VN2      | Vietnam                      | SEA              | Wave 3                                                    |

Official platform and regional hosts are listed in [Riot League routing documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed**. The platform-to-cluster mapping above is an implementation configuration that must be contract-tested against MATCH-V5 before enabling each platform. Revalidate when a platform is enabled or Riot changes routing.

## Search flow

1. Validate `platform`, `gameName`, and `tagLine` without stripping valid Unicode.
2. Resolve Riot ID through ACCOUNT-V1 on the platform's regional cluster.
3. Check the suppression lookup before persisting or scheduling additional calls.
4. Read current platform profile metadata through SUMMONER-V4 by PUUID; do not require an encrypted summoner ID.
5. Upsert current Riot ID and platform membership without retaining old visible names.
6. Return an opaque public player ID and cached profile if available.
7. Submit priority refresh jobs for stale rank, mastery, match IDs, match payloads, and projections.

Region is required because Riot's migration FAQ still recommends Region + Riot ID while League active-shard support is unfinished. Source: [official Riot ID migration FAQ](https://developer.riotgames.com/docs/summoner-name-to-riot-id-faq), verified 2026-07-14, classification **confirmed current guidance**, revalidate before implementing search and quarterly.

## Internal REST contract

All endpoints use `/v1`, JSON, a request ID, and a stable error envelope. PUUID and upstream encrypted identifiers never appear in public URLs or responses.

### Core routes

- Currently implemented: system/routing, player resolution/read, refresh status, account self/preferences/privacy/export/capability/session/device, saved-player/matchup, owner-only personal analysis/goals/explanations, and authorized privacy-DLQ replay routes, with OpenAPI generated from shared TypeBox schemas. Resolution/public reads, database account mode, private export storage, and privacy/analysis/AI workers are independently gated; authenticated account/admin/analysis surfaces are always `no-store`.
- `GET /v1/system/companion-capability` — fixed `disabled_pending_riot_review`; publishes only the review fixture availability, false Game Client/relay/pairing/Tauri flags, proposed official subset endpoint inventory, 1 Hz interval and ten-minute transient retention. It cannot activate a transport.
- `GET /v1/system/expansion-capabilities` — fixed configured-disabled platform waves, manual-only verification gate, disabled monetization/free-tier requirement and deferred PostgreSQL measurement state. It contains no price, entitlement, evidence, secret or activation mutation.
- `POST /v1/players/resolve` — `{ platform, gameName, tagLine }`; cached success or `202` refresh status.
- `GET /v1/players/{playerId}` — profile summary with independent source freshness.
- `POST /v1/players/{playerId}/refresh` — rate-limited asynchronous refresh.
- `GET /v1/players/{playerId}/matches` — cursor pagination, queue fixed to Ranked Solo/Duo.
- `GET /v1/matches/{matchId}` — normalized participants, timeline facts, and eligible findings.
- `GET /v1/champions/{championId}/roles/{role}` — patch/region/rank-filtered aggregates.
- `GET /v1/matchups/{championId}/{role}/{opponentId}` — statistical result plus separately labeled editorial guidance.
- `GET /v1/specialists` — champion/role/region/global/filter/sort/cursor query.
- `GET /v1/specialists/{specialistId}` — profile, score snapshot, components, evidence, and confidence.
- `GET /v1/refresh-jobs/{statusId}` — queued/running/succeeded/failed/expired.
- `GET /v1/account` — private application identity, preferences, and explicit capabilities via opaque user ID.
- `PATCH /v1/account/preferences` — private locale/timezone/consent mutation; rejects empty or unknown fields.
- `POST /v1/account/privacy-requests` — require a bounded `Idempotency-Key`, hash its user/type scope, and atomically accept an export/deletion request plus maintenance job as an opaque asynchronous case.
- `GET /v1/account/privacy-requests/{requestId}/export` — authorize the request against the active session owner, decrypt and integrity-check the unexpired artifact server-side, and stream gzip bytes with attachment, expiry, `no-store`, and `nosniff` headers.
- `POST /v1/admin/privacy-dead-letters/{deadLetterId}/replay` — require exact-origin session authentication, the distributed operation budget, and an active database `admin` grant; enqueue one new durable job and audit the fixed replay reason without returning internal job IDs.
- `GET /v1/account/riot-ownership-capability` — currently returns only the fixed disabled-pending-approval state; it contains no RSO configuration or ownership evidence.
- `GET /v1/account/saved-players` and `PUT|DELETE /v1/account/saved-players/{playerId}` — private saved/followed membership by opaque public player ID; these operations cannot create or overwrite verified ownership.
- `GET|PUT /v1/account/saved-matchups` and `DELETE /v1/account/saved-matchups/{championId}/{role}/{opponentChampionId}` — private champion/opponent/role composite saves without exposing internal row IDs.
- `GET /v1/account/devices` and `DELETE /v1/account/devices/{deviceId}` — list/revoke only active user-scoped opaque devices; never return credential or public-key hashes.
- `POST /v1/account/logout` — delete only the authenticated user's exact current database session; returns no content and is intentionally available during mutation-budget store outages.
- `GET /v1/account/analysis` — return only private opaque reports/scores/goals/weekly summaries for active RSO-evidenced owned Riot accounts; otherwise return the explicit ownership or benchmark availability state without fictional data.
- `POST /v1/account/analysis/goals` and `PATCH /v1/account/analysis/goals/{goalId}` — exact-origin, authenticated, distributed-budgeted owner-only goal creation/state changes. The client cannot submit a score, current value, achievement, evidence result, ownership assertion, or visibility flag.
- `POST /v1/account/analysis/explanations` — exact-origin, authenticated, distributed-budgeted owner-only asynchronous request returning `202`. The client supplies only one completed report ID, one to eight finding IDs from that report, locale, detail, and tone; it cannot supply arbitrary prompt text, evidence, facts, actions, output, model/provider, token/cost values, ownership, or visibility. The repository rechecks active RSO evidence, report ownership/completion, confidence-qualified source findings, canonical input hash, and deduplication before enqueue.

The committed OpenAPI artifact is generated from the registered Fastify routes. A pinned TypeScript SDK is then generated from that artifact; CI compares the live document, committed document, source hash, generated-file hash, and generator version. The web real-data client is server-only and accepts a clean HTTPS origin (localhost HTTP only); it is not selected by the current demo build.

Browser account requests use same-origin `/api/account/[[...path]]` BFF routes rather than exposing the API deployment origin or database session boundary to client components. The proxy has an exact method/path allowlist matching the implemented user `/v1/account` operations, including gzip export download and personal-analysis reads/goal/explanation mutations, forwards one Auth.js session cookie and only required headers, preserves exact-origin evidence on mutations, and returns `503 account_unavailable` when disabled or misconfigured. Admin DLQ replay is deliberately not in the user BFF allowlist. The BFF never proxies public Riot reads and never falls back to fixtures.

The M7/M8 capability routes are public read-only review metadata. They are generated into OpenAPI/SDK, have no environment switch or write route, and use literal false/disabled states so credentials alone cannot enable companion, regions, verification, monetization or an analytics store.

Budgeted account mutations pass through a separate injected atomic-store contract. The key subject is a one-way hash of the internal application user ID; each request consumes a 60-per-minute global window and a stricter operation window. `ACCOUNT_RATE_LIMIT_MODE=redis` registers a lazy ioredis adapter that consumes each fixed window with one Lua `EVAL`; the global and operation windows remain separate ordered atomic calls. Missing/store-error state returns `503 account_rate_limit_unavailable`; exhaustion returns `429 account_rate_limit_exceeded` with `Retry-After`. There is no in-process production fallback, and managed Redis concurrency/restart/load proof remains required before activation.

### Shared envelopes

`MetricEnvelope<T>` contains:

- `value`, `unit`, `sampleSize`, and `effectiveSampleSize`.
- `cohort` (queue, champion, role, rank band, region scope).
- `patches` and weighting/version.
- `sourceDistribution` and `sourceClass` (`riot_fact`, `derived`, `editorial`).
- `confidence` (`low`, `medium`, `high`) and numeric basis.
- `methodologyVersion`, `generatedAt`, `freshUntil`, and `limitations`.

`StructuredFinding` contains:

- `findingId`, `findingType`, `category`, `severity`.
- `time` or `window`, `evidence`, and `comparisonCohort`.
- `sampleSize`, `confidence`, `repeatCount`, `suggestedAction`.
- `ruleVersion`, `generatedAt`, and `limitations`.

`ErrorEnvelope` contains `code`, localized-safe `messageKey`, `requestId`, optional `retryAfterSeconds`, and field errors. Upstream bodies and secrets are never returned.

## Rate-limit and error behavior

- Maintain token/budget state per Riot key, route family, platform/regional cluster, method, and observed header window.
- Parse application/method/service headers when present; treat undocumented 429s as a separate upstream limit.
- On 429, halt the affected budget for `Retry-After`; do not busy-retry.
- Retry 408, 429, and transient 5xx with capped exponential backoff and full jitter; do not retry ordinary 4xx.
- Give interactive refresh jobs priority over discovery/backfill without reserving the entire budget.
- Circuit-break degraded route/cluster combinations and serve transparently stale data.

Official rate-limit types, starting key budgets, and `Retry-After` behavior come from [Riot Developer Portal documentation](https://developer.riotgames.com/docs/portal), verified 2026-07-14, classification **confirmed**, revalidate before Riot-client implementation, production-key approval, or scale changes.

Implementation recheck: `Retry-After`, `X-Rate-Limit-Type`, key-tier boundaries, non-JSON error-body caution, and 429 halt behavior were reverified 2026-07-15, classification **confirmed/changeable**, revalidate before distributed budget implementation, credential configuration, and release. The current package implements only pure parsing/classification/jitter primitives; it does not claim to be a coordinated budget manager and does not invent undocumented budget-window header names.

## Data Dragon handling

- Poll `versions.json` hourly and region realms daily; do not assume the newest CDN version equals a match's game version.
- Record `gameVersion`, selected `dataDragonVersion`, locale, retrieval time, and checksum.
- Support `en_US` and `tr_TR` data at launch.
- Retain manifests indefinitely for reproducibility; reference CDN assets rather than copying unnecessary files.
- Apply controlled artwork crops/overlays and fall back safely when an asset is absent.

Official basis: [Riot Data Dragon documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed with documented update lag**, revalidate every patch.

## Fixtures and contract drift

- Store sanitized official sample/captured payloads only under a dedicated test fixture path after implementation begins.
- Remove direct identifiers and never commit keys or authorization headers.
- Tag each fixture with endpoint, capture date, route, game version, schema hash, and allowed test use.
- Production provider selection is explicit and fails closed; `demo` can never be an automatic fallback.
- Nightly private contract probes compare schema hashes and alert without automatically accepting breaking changes.

## Staleness defaults

| Data                     | Fresh for                                                    | Refresh behavior                                |
| ------------------------ | ------------------------------------------------------------ | ----------------------------------------------- |
| Current Riot ID          | 7 days                                                       | Refresh with searched profile or ownership flow |
| Rank                     | 15 minutes high-elo; 2 hours searched profile                | Interactive priority when stale                 |
| Mastery                  | 24 hours                                                     | Background after profile request                |
| Match IDs                | 5 minutes interactive; 2 hours crawler                       | Cursor from newest known start time             |
| Completed match/timeline | Immutable after successful normalization, barring correction | Refetch only on parser/source repair            |
| Specialist snapshot      | 6 hours                                                      | Incremental plus nightly full recomputation     |
| Build/matchup aggregates | 12 hours/current patch                                       | Incremental plus nightly reconciliation         |
| Data Dragon manifest     | 1 hour                                                       | Patch-detection job                             |

Defaults are operational decisions, not Riot guarantees, and are admin-configurable/versioned.
