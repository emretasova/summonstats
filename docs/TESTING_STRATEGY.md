# Testing Strategy

Status: Required quality plan

Last updated: 2026-07-16

## Test principles

- Test domain behavior at the lowest useful level and prove critical flows end to end.
- Use deterministic clocks/random seeds and versioned fixtures.
- Mock the network boundary, not internal domain logic.
- Production paths never use demo fixtures.
- Every method/version change adds golden evidence and migration/backfill tests.
- A skipped required test is a disclosed blocker, not a pass.

## Available commands

The root workspace currently provides:

```powershell
pnpm docs:lint
pnpm docs:links
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:contract
pnpm test:api-client
pnpm test:database
pnpm test:privacy
pnpm test:redis
pnpm test:riot
pnpm test:stats
pnpm test:ai
pnpm test:companion
pnpm test:expansion
pnpm test:worker
pnpm api:generated:check
pnpm db:check
pnpm test:e2e
pnpm test:a11y
pnpm test:visual
pnpm test:browser
pnpm build
```

`test:contract` covers the public TypeBox/Fastify/OpenAPI boundary, including authenticated account, private analysis/goals/explanations, binary export, admin replay, and literal-disabled companion/expansion capability schemas; `test:api-client` exercises the generated SDK and drift checks. `test:database` applies all ten migrations to ephemeral PGlite. `test:worker`, `test:stats`, and `test:ai` cover the M4–M6 deterministic boundaries. `test:companion` runs companion-core plus review-app cases for approved subset normalization, identity/unknown-field removal, prohibited concepts/manual inputs, zero-to-three alternatives, relay minimization, 1 Hz/fixed-error/cleanup lifecycle, pairing entropy/TTL/replay, and hard-disabled review runtime. `test:expansion` covers all-platform wave/cluster completeness, approval/operational blockers, meaningful free tier, paid/verified-profile gates, no automated identity matching, and the two-month optimized PostgreSQL rule. `test:redis` remains opt-in. Managed services, real M5/M6 evidence, native Tauri/Windows/security/signing, live pairing/relay, Wave 1 operational proof, verified-profile workflow, billing and measured PostgreSQL reviews remain external suites/gates.

## Unit tests

- Platform/cluster mapping, Riot ID parsing/Unicode transport, opaque IDs, staleness, and error mapping.
- Rate header parsing, budget windows, retry classification, `Retry-After`, jitter, and circuit state with fake clocks.
- Normalizers for every accepted Riot DTO/schema version and missing/zero fields.
- OTP eligibility/category/formula/confidence/tie-breaks, Bayesian adjustment, intervals, and decay.
- Build/rune/matchup weighting, redistribution, thresholds, and bias buckets.
- Analysis rule positive/negative/boundary/missing/ambiguous cases.
- Performance Score bounds/fallbacks before enablement.
- AI request redaction/rejection, exact response schemas, evidence/finding/action references, unsupported-number and prohibited-content checks, provider HTTP allowlist/body/usage boundaries, budgets, cost settlement, cache/in-flight collapse, and deterministic fallback.
- Pairing entropy/expiry/replay/revocation and live state minimization.
- Companion upstream-subset normalization, identity/unknown-field removal, closed manual conditions, prohibited concept recursion, alternative count/limitations, relay sequence, poll rate/failure/cleanup and fixture-only runtime.
- Region wave/cluster completeness, activation evidence invariants, free-tier preservation, commercial/verified-profile hard gates, and analytics-store measurement threshold.

## Contract tests

- Official endpoint method/path/route/DTO snapshots captured only from current Riot reference during M2.
- Platform-to-regional-cluster matrix for every configured platform; disabled platforms still validate configuration.
- Data Dragon version/locale/missing-asset behavior.
- OpenAPI breaking-change detection and generated-client compatibility.
- Generated-client drift, opaque path parameters, server-only origin validation, and absence of public PUUID fields.
- Application-user/privacy opaque IDs, no-store account responses, fail-closed session/service boundaries, and an RSO capability that exposes no provider/client/secret state.
- Owner-only personal-analysis/goal schemas, exact RSO-evidence authorization, private-only visibility, opaque IDs, no-store responses, and score/achievement fields that cannot be client-written.
- Owner-only explanation creation permits only report/finding IDs plus bounded presentation preferences; rejects prompt/output/model/cost fields; requires exact source ownership/confidence; and returns an opaque asynchronous state.
- Database repository/migration contracts and object-storage lifecycle metadata.
- DTO drift quarantines payload and fails normalization rather than accepting unknown shapes.

Official endpoint/routing reference: [Riot League documentation and API reference](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed but changeable**, revalidate when capturing fixtures, on every deprecation/patch notice, and before release.

Implementation recheck: the official platform/regional host list and route-family guidance were reverified 2026-07-15, classification **confirmed but changeable**. Exact endpoint snapshots remain intentionally absent until the official live reference is captured for private M2 staging.

## Integration tests

Use ephemeral PostgreSQL and Redis, local object-storage substitute, a programmable fake Riot HTTPS server, and fake clock.

- Resolve -> platform account -> refresh jobs -> match/timeline -> normalize -> projections -> API.
- Interactive priority versus crawler with shared budgets.
- Duplicate delivery, worker restart, partial source completion, transaction rollback, retry, terminal DLQ, and replay.
- Projection rebuild by method version and source watermark.
- Cache stale-while-revalidate/invalidation and regional outage isolation.
- Deletion/suppression across database, queue, cache, source objects, projections, exports, and rediscovery.
- Auth session/revocation/RBAC; later RSO link/unlink race cases.
- Host-only Auth.js cookie forwarding through the Next.js BFF, exact-origin mutation evidence, logout-cookie expiry, device ownership/revocation, and deletion-request response/session races.
- Idempotent personal-analysis publication, low-sample suppression, rolling-goal updates, analysis export, account/Riot purge cascades, and unauthorized owner reads/writes.
- Idempotent AI request publication, ownership/source-confidence rejection, duplicate collapse, stale lease recovery, old-token fencing, bounded retry/terminal failure, structured fallback completion, export, queued-work cancellation, and account/Riot purge.

## Statistical tests

- Current deterministic M5 coverage: fixed benchmark/score/rule/weekly golden cases; percentile direction, bounds, and monotonicity; exact 500-sample/fallback gates; tail winsorization; missing-category reweight/suppression; duplicate evidence; result-metric absence; rule threshold/no-claim bands; pattern deduplication/confidence; trend sparsity; goal windows; calibration sample/decile/fallback/monotonicity/bounds/suppression/time-split pass/fail gates.
- Fixed golden datasets with independently calculated expected outputs.
- Property tests for score bounds/monotonicity and absence of rank/LP influence.
- Monte Carlo calibration for Beta posterior intervals and sparse-cohort shrinkage.
- Wilson interval cross-checks and fallback threshold boundaries.
- Patch/inactivity decay and effective-sample tests.
- Bias tests: winners-only exclusion, incomplete build inclusion, per-player cap, purchase-time/state stratification, and ambiguous-role exclusion.
- Global outputs never use undocumented server-strength coefficients.
- Backtest stability is reported with uncertainty and is not used to tune toward known personalities.

The current connection-free cases prove calculation invariants, not population calibration. Monte Carlo calibration, real patch-transition cohorts, temporal leakage testing, correlation/sensitivity analysis, historical backtests, and independent statistical review remain mandatory before a private score surface can be enabled.

## End-to-end tests

Critical English and Turkish flows:

1. Homepage -> region/Riot ID search -> queued refresh -> player profile.
2. Player -> match history -> match detail -> finding evidence/methodology.
3. Champion -> role -> matchup -> build/rune samples.
4. Specialist filters/sorts -> profile -> score components/confidence.
5. Demo banner and production no-fixture invariant.
6. Stale, rate-limited, upstream-down, deleted, insufficient-sample, and not-found states.
7. Admin authentication/authorization, configuration versioning, DLQ replay, and audit.
8. Disabled/misconfigured account state without private fixtures and disabled logout/device BFF calls; later managed account save/export/delete/RSO/device revoke, AI fallback, and companion pairing.

## Accessibility, responsive, and visual tests

- axe plus manual keyboard/screen-reader checks for critical flows.
- WCAG 2.2 AA contrast, visible focus, semantic tables/charts, live refresh announcements, error summaries, and reduced motion.
- Viewports: 360, 390, 768, 1024, 1280, 1440; 200% zoom and long Turkish/Riot ID content.
- Visual snapshots by stable fixture/theme/viewport; approve intentional changes with design review.
- Data-rich table/card transformations retain sample/confidence/methodology.

## Security and privacy tests

- Secret scanning and client-bundle inspection for server-only values.
- CSRF, XSS/editorial sanitization, SSRF host allowlist, SQL injection, session fixation/rotation, authz matrix, and abuse limits.
- PUUID/Riot ID/email/token/log redaction assertions.
- Email-auth partial/weak/unsafe configuration rejection, disabled-by-default behavior, database ownership-evidence constraints, and rejection of unapproved OAuth identities.
- Duplicate/oversized/invalid session cookies, bearer ambiguity, cross-origin account mutations, missing privacy idempotency keys, saved-to-owned overwrite races, and immediate deletion revocation.
- BFF method/path/header/cookie allowlists, bounded mutation bodies, exact browser origin, upstream timeout/failure sanitization, and no-cache account responses.
- Hashed account-budget subjects, global/per-operation policies, atomic Lua fixed-window semantics, unavailable/malformed-store fail-closed behavior, exact `429`/`Retry-After`, identifier-free telemetry, managed Redis concurrency/server-restart/outage tests, and logout availability during store outage.
- Export authorization, envelope tamper/expiry/key rotation, storage cleanup, direct-data purge, verified Riot suppression, rebuild completion, DLQ authorization/replay, and backup-restore deletion drills.
- Privacy-job token hashing, unexpired-lease fencing, stale-claim recovery, retry timing, attempt exhaustion, one-time DLQ persistence, and crash-before/after-effect recovery.
- Privacy outbox dispatch-token hashing, fixed BullMQ identity, execution-before-ack receipt recovery, duplicate publication, stale publisher fencing, dispatch retry/exhaustion, and publish/ack crash recovery.
- Admin critical-change approval/audit.
- Companion pairing brute force/replay/cross-user/revoked-device/update-signature/capability audit.
- Policy corpus ensures hidden MMR, enemy cooldown/location tracking, automated input, and identity inference cannot produce output.
- AI provider boundary tests ensure redirects, non-HTTPS/unallowlisted endpoints, wrong media type, oversized/malformed envelopes, missing usage, unsafe output, timeout, over-budget, and provider errors never escape strict fallback behavior or leak raw errors.

## Performance and resilience

- Cached read and refresh-submission p95 targets at expected/2x load.
- Search burst cannot exhaust Riot budgets or starve interactive work indefinitely.
- Queue backlog recovery, worker scale, Redis restart/loss, PostgreSQL failover/restore, object-storage failure, and regional Riot outage.
- Aggregate rebuild time/storage/cost is measured before adding regions.
- Web Core Vitals and bundle budgets per page type.

## Fixtures

- Unit/integration fixtures are sanitized, deterministic, minimum-size, source/version tagged, and legally/policy appropriate.
- Demo fixtures live in a separate provider/package and carry an unavoidable visual label.
- Production imports of the demo provider fail a static/build test.
- Never record authorization headers, API keys, PUUIDs, email, RSO tokens, or unredacted local payloads.

## Milestone evidence

| Milestone | Required artifacts                                                                                                   |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| M0        | Required-file list, cross-link/source audit, `git diff --check`, status                                              |
| M1        | CI report, Playwright video/screenshots, a11y/visual reports, production no-fixture test, hosted legal/prototype URL |
| M2        | OpenAPI/schema diff, route matrix, Riot fake-server/rate-limit report, migration plan, idempotency/DLQ tests         |
| M3        | Production approval record, Wave 1 smoke/load report, dashboards, compliance checklist, bilingual E2E                |
| M4        | Preapproval auth/schema evidence; then RSO approval, authz report, and export/deletion/suppression drill before exit |
| M5        | Statistical review, calibration/backtest, private score UX/a11y evidence                                             |
| M6        | AI golden/red-team evaluation, provider privacy review, fallback/cost report                                         |
| M7        | Riot live review, Windows matrix, pairing/security/privacy capture, signed artifact verification                     |

## Definition of test-complete

The required commands pass in CI; flaky tests are fixed or quarantined with owner/deadline and cannot protect a release gate; fixtures and expected outputs are reviewed; security/privacy/compliance evidence is attached; and unresolved external approvals remain hard-disabled.
