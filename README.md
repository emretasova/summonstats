# SummonStats

SummonStats is a League of Legends analytics and coaching platform focused on public player statistics, role-aware champion intelligence, high-elo specialist discovery, and evidence-grounded post-game review.

This repository now contains the **fixture-isolated M1 prototype, credential-free M2 foundations, release-gated M3 contracts, locally complete M4/M5/M6 implementations, approval-gated M7/M8 preparation, and frontend FE-0/FE-1/FE-2 foundations**. It includes the bilingual web/account/private-analysis surface, schema-first API/generated SDK, database/worker/privacy foundations, deterministic statistics, grounded AI explanations, a policy-safe companion protocol core plus fixture-only bilingual review app, fail-closed regional/commercial expansion evaluators, and a locale-correct replaceable app shell. It has no approved public Riot connection, configured managed services, approved Riot ownership, activated personal score or external AI provider, native Tauri binary, Game Client connection, relay/pairing service, enabled additional region, verified-profile workflow, payment, subscription, or analytics-store migration. The existing [`graphics/logo.png`](graphics/logo.png) and landing video are registered as `review_only`; a cropped logo derivative is used only on demo/local review surfaces, and both sources still require ownership and Riot IP review before public production use.

## Local development

```powershell
pnpm install
pnpm dev
```

Open `http://localhost:3000/en` or `http://localhost:3000/tr`. Every current product surface is fictional demo data and is visibly labeled. `NEXT_PUBLIC_DATA_MODE=demo` is the only accepted data mode; a future Riot-backed provider must fail independently and must never fall back to fixtures.

An independently gated local real-data path is available at `http://localhost:3000/local/en` and `http://localhost:3000/local/tr`. It requires owner-supplied local PostgreSQL, Redis, a server-only developer key, and two local restricted-identity keys. `RIOT_DATA_MODE=local_development` is rejected in production, forces the API to `127.0.0.1`, accepts loopback Redis only, persists compressed raw responses under the ignored `.local-data/` root, normalizes queue `420`, rebuilds local public aggregates, and never falls back to demo fixtures. Follow [Owner actions and local setup](docs/OWNER_ACTIONS.md), apply `pnpm db:migrate`, then run `pnpm dev:riot-local`.

The API runs at `http://localhost:3001`, with OpenAPI UI at `http://localhost:3001/documentation`. It returns `503 real_data_unavailable` by default. Explicit local mode connects the real player-resolution/refresh queue, opaque job status, normalized public reads, match/champion/matchup/specialist contracts and local worker; the Riot key never enters the API or web process.

Focused checks are available through `pnpm test:contract`, `pnpm test:api-client`, `pnpm test:database`, `pnpm test:privacy`, `pnpm test:riot`, `pnpm test:stats`, `pnpm test:ai`, `pnpm test:companion`, `pnpm test:expansion`, `pnpm test:worker`, `pnpm db:check`, and `pnpm api:generated:check`.

M4 email authentication defaults to `AUTH_MODE=disabled`. Enabling it requires an owner-configured PostgreSQL database, Auth.js secret, HTTPS application origin, verified Resend sender, and transactional-email key. Riot Sign On has no environment switch or provider in the current build and remains hard-disabled pending separate Riot approval.

The API account repository independently defaults to `ACCOUNT_DATA_MODE=disabled`. Explicit `database` mode requires `DATABASE_URL` and `PUBLIC_WEB_ORIGIN`; it accepts only a forwarded Auth.js database-session cookie, requires exact-origin account mutations, and never treats a saved public player as an owned Riot account. It can revoke the current database session and list/revoke only the authenticated user's active opaque devices. Account mutations use a hashed-subject, global-plus-operation distributed budget contract. `ACCOUNT_RATE_LIMIT_MODE=redis` explicitly selects the lazy, atomic Redis adapter; disabled or unavailable budget state fails closed while logout remains available. A versioned diagnostics channel emits only operation/scope/outcome evidence, and the opt-in `test:redis` suite requires an explicit real test endpoint. Export/deletion requests create durable maintenance jobs. Fenced execution, a separately fenced PostgreSQL-to-BullMQ outbox, deterministic BullMQ identity, retry scheduling, publish/ack recovery, AES-256-GCM encrypted gzip exports, owner-only download, expiry cleanup, idempotent purge/tombstone/suppression, rebuild scheduling, verified Riot deletion, and admin-authorized audited DLQ replay are implemented. `PRIVACY_WORKER_MODE=live` constructs the dispatcher/processor only when PostgreSQL, Redis, private Supabase storage, and a versioned server-side export keyring are all valid; the default is disabled.

The web account BFF independently defaults to `ACCOUNT_BFF_MODE=disabled`. Explicit `enabled` mode requires complete email-auth configuration and `SUMMONSTATS_API_BASE_URL`; it proxies only the documented account route/method matrix, forwards exactly one allowlisted Auth.js session cookie, enforces same-origin mutations, and never substitutes demo account data. A successful API logout also expires that exact host cookie. The localized `/en/account` and `/tr/account` pages visibly report disabled or rejected configuration until that boundary is ready.

The M5 `@summonstats/analysis` package is connection-free and deterministic. It selects the narrowest cohort reaching 500 effective observations, records fallback penalties, computes winsorized comparison percentiles while retaining raw values, and suppresses unsupported metrics. Its experimental Performance Score is always private, accepts only an explicit observable-metric registry, has no match-result component, requires at least two eligible metrics in four categories, and suppresses excessive missing weight. The analytics worker produces versioned threshold findings, score/trend/goal/weekly projections and persists them through an idempotent owner-only repository. `/v1/account/analysis`, its exact BFF allowlist, and the English/Turkish account panel expose only opaque private contracts; without active RSO-backed ownership they show the explicit approval gate and no fictional score. Account export/purge covers every M5 row. Synthetic calibration tests are implementation evidence only: live activation still requires approved RSO, normalized M2 facts, representative production-sized cohorts, time-split backtests, independent statistical/human review, and deployed accessibility evidence.

The M6 `@summonstats/ai` package accepts only bounded, confidence-qualified structured findings and approved action references. It rejects identity, credential, URL, prompt-injection, unsupported-number, prohibited-gameplay, and ungrounded-action content; validates exact bilingual structured output; applies request/subject/global cost budgets, deterministic cache keys and in-flight collapse; and returns localized deterministic evidence-grounded fallback on every provider, timeout, validation, or budget failure. Migration `0009`, a fenced owner-only repository/worker, `POST /v1/account/analysis/explanations`, generated contracts, the exact BFF route, bilingual evidence-primary UI, `account-export-v3`, and purge coverage are implemented. `AI_EXPLANATION_MODE=disabled` remains the default. External provider activation still requires approved/configured ownership and normalized findings, provider privacy/no-training/no-retention review, managed durable cache/budget adapters, credentials, real English/Turkish evaluation, product-audit review, and deployed accessibility evidence.

M7 preparation adds `@summonstats/companion-core`: an identity-minimizing self/game-state normalizer, closed manual-condition policy, prohibited-concept scanner, 1 Hz poll controller port, end-plus-ten-minute cleanup, zero-to-three player-choice alternatives, minimized relay delta schema, and 128-bit/five-minute/single-use hash-only pairing protocol. `apps/companion` is a bilingual Vite review fixture whose CSP blocks all connections; runtime state fixes Game Client, relay, pairing, Tauri and distribution to `false`. It is not a native companion and cannot connect to League. `GET /v1/system/companion-capability` exposes that disabled boundary for review.

M8 preparation adds `@summonstats/expansion`: a complete 16-platform Wave 1/2/3 catalogue with every platform configured-disabled, an evidence gate that can only report eligibility, a meaningful free-tier catalogue with paid access disabled, a manual-only verified-profile gate, and a measurement-only PostgreSQL/analytics-store evaluator. `GET /v1/system/expansion-capabilities` exposes only fail-closed states. No region, verification, monetization or new store is activated.

## MVP

The first production-key-ready release is a bilingual (English and Turkish) public analytics product for EUW, KR, TR, and NA. It will provide:

- Region plus `GameName#TagLine` search.
- Ranked Solo/Duo player profiles, ranks, mastery, and recent matches.
- Match details with limited deterministic findings.
- Role-aware champion, matchup, build, and rune statistics.
- High-elo specialist discovery and explainable Specialist Score leaderboards.

Live accounts and Riot Sign On, external AI generation, subscriptions, additional regions, verified profiles, and the native Windows companion remain gated capabilities. No public alpha or beta may use a development or personal Riot API key.

## Planning documents

- [Product specification](docs/PRODUCT_SPEC.md)
- [Riot compliance](docs/RIOT_COMPLIANCE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [API and data sources](docs/API_AND_DATA_SOURCES.md)
- [Sanitized local Riot API data report](docs/LOCAL_RIOT_API_DATA_REPORT.md)
- [OTP and statistics](docs/OTP_AND_STATISTICS.md)
- [Analysis engine](docs/ANALYSIS_ENGINE.md)
- [AI architecture](docs/AI_ARCHITECTURE.md)
- [Companion architecture](docs/COMPANION_ARCHITECTURE.md)
- [Frontend design system](docs/FRONTEND_DESIGN_SYSTEM.md)
- [Frontend master plan](docs/frontend/FRONTEND_MASTER_PLAN.md)
- [Frontend execution system](docs/frontend/FRONTEND_EXECUTION_SYSTEM.md)
- [Frontend visual direction](docs/frontend/FRONTEND_VISION.md)
- [Frontend audit](docs/frontend/AUDIT.md)
- [Frontend page map](docs/frontend/PAGE_MAP.md)
- [Frontend closure matrix](docs/frontend/CLOSURE_MATRIX.md)
- [Active frontend design profile](docs/frontend/designs/immersive-esports-v1.md)
- [Frontend visual decisions](docs/frontend/reviews/visual-decisions.md)
- [Deferred frontend ideas](docs/frontend/reviews/deferred-ideas.md)
- [Security and privacy](docs/SECURITY_AND_PRIVACY.md)
- [Testing strategy](docs/TESTING_STRATEGY.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Owner actions and external setup](docs/OWNER_ACTIONS.md)
- [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md)
- [Implementation status](docs/IMPLEMENTATION_STATUS.md)
- [Decision log](docs/DECISIONS.md)
- [Risks and assumptions](docs/RISKS_AND_ASSUMPTIONS.md)
- [Living execution plan](PLANS.md)

## Current gates

1. Capture the first CI report and complete manual screen-reader review.
2. Review legal copy and publish the fixture prototype on an owner-approved domain.
3. Register and verify the product with Riot.
4. Obtain a production API key before any public real-data release.
5. Obtain separate Riot Sign On approval before claiming Riot-account ownership.

SummonStats is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
