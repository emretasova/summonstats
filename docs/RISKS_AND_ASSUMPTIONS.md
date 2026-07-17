# Risks and Assumptions

Status: Active register

Last updated: 2026-07-16

## Assumptions

- A1: No Riot product, production-key, or RSO approval currently exists. Public real-data release remains gated.
- A2: The GitHub repository `emretasova/summonstats` is the intended remote and the local `master` branch has no commits.
- A3: Public analytics is the first MVP and managed startup infrastructure is acceptable.
- A4: Wave 1 is EUW1, KR, TR1, and NA1; every official platform is modeled but disabled until its wave.
- A5: English is canonical and Turkish has equal critical-flow quality.
- A6: `graphics/logo.png` is user-supplied but its provenance, IP safety, and production fitness are not established.
- A7: A small initial team favors modular Fastify over NestJS and managed services over dedicated cloud infrastructure.
- A8: Ranked Solo/Duo data and Master+ discovery can provide sufficient MVP samples within production-key budgets; this must be measured privately.
- A9: Public URLs need stable opaque IDs while current Riot ID remains display/SEO context.
- A10: Composition capability data not safely supplied by Data Dragon will be a human-maintained, versioned taxonomy rather than scraped/invented.
- A11: Exact Riot endpoint paths, DTOs, and budget-window header behavior will be captured from the current official reference and private responses before any live adapter is enabled.
- A12: PGlite is suitable for fast migration/constraint checks, but managed PostgreSQL restore, concurrency, pooling, extension, and operational behavior still require service-backed integration drills.
- A13: A verified transactional-email sender/domain and managed PostgreSQL service will be selected before email authentication is enabled; local schema/configuration evidence is not deployment readiness.
- A14: The separately deployed Next.js application can safely proxy account requests to the API over HTTPS while retaining a host-only Auth.js cookie; this requires deployment and browser verification before account activation.
- A15: Redis can provide atomic account-mutation windows across API replicas; process-local counters are not accepted as a production fallback, and current-session logout must remain available during a store outage.
- A16: The locally integrated M5 formula, private surface, and synthetic calibration harness are implementation scaffolding rather than evidence that thresholds, weights, or population behavior are calibrated; no live score is enabled until real eligible cohorts, approved ownership, and independent review exist.
- A17: The generic M6 provider boundary can support a vendor with reviewed structured-output, no-training/no-retention, deletion, regional, and cost controls; no external generation is enabled until a specific provider/configuration proves those assumptions and managed durable cache/budget adapters exist.
- A18: The proposed M7 subset of `/liveclientdata/gamestats` and `/liveclientdata/activeplayer`, approximately 1 Hz polling, closed self/team manual inputs, and zero-to-three alternatives may be reviewable, but Riot has not approved this exact inventory. No native adapter or release may rely on the assumption before written review and current documentation checks.
- A19: An all-platform catalogue, meaningful free-tier definition, manual verification policy, and PostgreSQL decision rule are design evidence only. They do not establish Riot approval, rate-budget capacity, deletion readiness, professional identity, payment authorization, or a measured need for another analytics store.

## Risk register

| ID  | Risk                                                                      | Likelihood / impact | Mitigation and trigger                                                                                                                                            |
| --- | ------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Production key denied/delayed                                             | High / Critical     | Build reviewable fixture prototype/legal flow; no public real-data beta; revise scope from Riot feedback                                                          |
| R2  | Specialist Score treated as unofficial skill ladder                       | Medium / Critical   | Exclude rank/LP, specialization language/method disclosure, Riot review, kill switch                                                                              |
| R3  | Named public profiles raise privacy/policy concern                        | Medium / High       | Current public data only, opaque IDs, no hidden players/history, suppression/deletion, approval review                                                            |
| R4  | Rate limits insufficient for global discovery                             | High / High         | Wave rollout, priority budgets, caching/dedupe, Master+ only, measure cost, request expansion after good standing                                                 |
| R5  | Riot DTO/route/policy changes                                             | High / High         | Boundary validation, quarantines, source register, contract probes, feature flags, recurring revalidation                                                         |
| R6  | Role/opponent inference contaminates matchups                             | High / High         | Confidence model, exclude ambiguous matches, sample disclosure, version/reprocess                                                                                 |
| R7  | Sparse champion-role cohorts distort stats                                | High / Medium       | Bayesian shrinkage, fallback hierarchy, effective sample/intervals, suppress low samples                                                                          |
| R8  | Build recommendations imply causality                                     | Medium / High       | Descriptive language, state/time stratification, incomplete paths, source distribution/limitations                                                                |
| R9  | Cross-region output implies server strength                               | Medium / High       | No region coefficient, within-region normalization only, region/confidence visible, wording tests                                                                 |
| R10 | PostgreSQL analytics cost/performance                                     | Medium / High       | Projections, indexes, partitions, rebuild/query instrumentation; analytics-store decision gate                                                                    |
| R11 | Multi-vendor outage/cost/lock-in                                          | Medium / Medium     | Containers/standard PostgreSQL/Redis, budgets, backups/restore, provider abstraction/runbooks                                                                     |
| R12 | Deletion cannot remove derived contribution                               | Medium / Critical   | Lineage/additive counts, suppression-first, rebuild queues, deletion/restore drills                                                                               |
| R13 | Secret or PUUID leaks to clients/telemetry                                | Medium / Critical   | Server-only modules, encryption/opaque IDs/redaction, scans/bundle/log tests, rotation                                                                            |
| R14 | Demo data appears as real                                                 | Low / Critical      | Separate provider, unavoidable banner, production build invariant/fail closed                                                                                     |
| R15 | RSO unavailable or integration changes                                    | High / High         | Auth/ownership separation; no ownership claim; follow approved instructions only                                                                                  |
| R16 | AI hallucinates facts/actions                                             | Medium / High       | Structured findings, strict schema/references, numeric validation, deterministic fallback, red team                                                               |
| R17 | Live companion violates fair play                                         | Medium / Critical   | Deferred exact Riot review, field/manual-input allowlist, no enemy memory/cooldowns/input/overlay, kill switch                                                    |
| R18 | Local Game Client schema/Vanguard breaks companion                        | High / High         | Adapter/version validation, graceful disable, Windows tests, no unsupported workaround                                                                            |
| R19 | Pairing/session takeover                                                  | Medium / Critical   | 128-bit one-time tickets, same-user confirmation, device-bound short tokens, WSS, revocation/tests                                                                |
| R20 | Brand/logo infringes Riot/third-party rights                              | Medium / High       | Provenance/legal review, original simplified identity, permitted assets only, no endorsement/client clone                                                         |
| R21 | Turkish localization causes incorrect claims                              | Medium / Medium     | Professional review, glossary/ICU, bilingual golden/E2E, methodology equivalence                                                                                  |
| R22 | Verified professional/social identity is wrong                            | Medium / High       | Opt-in/manual evidence, reviewer/audit/expiry, no automated real-world matching                                                                                   |
| R23 | Raw-retention window too short for repairs                                | Medium / Medium     | Monitor parser incident recovery; increase selectively within budget/privacy bounds                                                                               |
| R24 | Benchmarks encode patch or outcome bias                                   | High / High         | Patch windows/weights, cohort/fallback disclosure, calibration/backtests, immutable versions                                                                      |
| R25 | Small team overextends into full vision                                   | High / High         | Milestone gates, MVP non-goals, WIP limits, measure value before M4+                                                                                              |
| R26 | OpenAPI and generated consumers drift                                     | Low / High          | Compare live Fastify schema, committed artifact, generated hash, pinned generator, typecheck, and contract tests                                                  |
| R27 | Partial rate primitives are mistaken for a safe live budget manager       | Medium / Critical   | Keep source adapters disabled; require Redis windows, fake-clock concurrency tests, and staging evidence before credentials                                       |
| R28 | Release-gated M3 code is accidentally activated before approval           | Medium / Critical   | Keep demo as the only web mode, server-only provider config, disabled stores, no credentials, CI gate, and release checklist                                      |
| R29 | Dependency install scripts expand the supply-chain attack surface         | Low / High          | Explicit pnpm build allowlist; deny optional msgpackr native build; frozen lockfile; review upgrades and required scripts                                         |
| R30 | Auth.js beta or adapter behavior changes before account launch            | Medium / High       | Pin versions; schema/session contract tests; recheck official docs and migration output on every upgrade; staged activation                                       |
| R31 | RSO is accidentally treated as a normal OAuth configuration               | Low / Critical      | No provider/env switch; database rejects OAuth identities; false capability contract; approval plus code/schema review gate                                       |
| R32 | BFF cookie forwarding or origin configuration weakens account auth        | Medium / Critical   | Exact route/method/header matrix; disabled default; one cookie; exact origin; bounded body/timeout; managed CSRF/load tests                                       |
| R33 | Privacy request is accepted but export/purge never completes              | Medium / Critical   | Transactional request; fenced live runtime, heartbeat, DLQs/replay, immediate revocation; managed SLA/restart drills                                              |
| R34 | Account rate store outage either permits abuse or blocks safety           | Medium / High       | Lua adapter; fail-closed mutations; logout exempt; no-skip real suite; sanitized events; managed restart/load evidence                                            |
| R35 | Export key/storage failure exposes or strands private export data         | Low / Critical      | AES-GCM envelope, private bucket, versioned keyring, owner API download, 24-hour cleanup; managed rotation/outage drills                                          |
| R36 | Restore reintroduces deleted Riot/application data                        | Medium / Critical   | Suppression-first unique tombstones, rebuild completion evidence, restore-before-ingestion runbook and managed restore drill                                      |
| R37 | Private Performance Score is misread as skill/MMR or is poorly calibrated | High / Critical     | Private-only fixed output, no result/rank/LP input, suppression-first gates, explicit limitations, calibration/backtests, human review, kill switch               |
| R38 | AI provider retains private evidence or changes model/policy unexpectedly | Medium / Critical   | Default-off exact endpoint/model policy; legal/privacy/no-retention review; redacted schema; export/purge; version/kill-switch/change evaluation                  |
| R39 | AI budget/cache inconsistency duplicates cost across worker replicas      | Medium / High       | Injected durable reservation/cache ports; canonical hashes; database dedupe/leases; managed concurrency/restart/outage/cost-cutoff evidence                       |
| R40 | Fixture companion is mistaken for a native or Riot-approved product       | Medium / Critical   | Fixed review-only mode, no-network CSP, literal-disabled API state, no native dependency/transport, explicit copy and release checklist                           |
| R41 | Verified-profile claim enables impersonation or excessive evidence        | Medium / Critical   | Manual opt-in review, RBAC/audit, minimized retention, consent, expiry, appeal/revoke, no automated real-world identity matching                                  |
| R42 | Monetization is enabled before Riot status/free-tier requirements pass    | Low / Critical      | No price/checkout/webhook/entitlement, literal-disabled tier, evidence gate, explicit audited activation and legal/refund review                                  |
| R43 | Region rollout exceeds Riot budgets or deletion/monitoring capacity       | High / High         | Every platform disabled; wave dependency; route/rate/deletion/monitoring proof per platform; gradual rollback-capable activation                                  |
| R44 | Analytics-store migration increases cost or breaks privacy lineage early  | Medium / High       | Keep PostgreSQL; require two optimized measured SLO-miss months; explicit architecture/privacy migration decision; no automatic vendor selection                  |
| R45 | Developer key or local raw data is exposed through a public bind or Git   | Medium / Critical   | Production-forbidden selector, forced loopback API/Redis, worker-only key, ignored local root/env files, no fixture fallback, pre-release secret scan             |
| R46 | Stable lookup or encryption key loss makes identity data unusable         | Medium / Critical   | Independent 32-byte keys, versioned ciphertext, managed backup/KMS before staging, rotation owner and restore drill                                               |
| R47 | Local aggregate samples are mistaken for production-quality evidence      | High / High         | `LOCAL_OBSERVED` cohort, visible local banner, sample/method limitations, eligibility gates, independent review before public activation                          |
| R48 | Review-only logo/video ships as publicly approved brand material          | Medium / High       | Typed `review_only` manifest, public-production build rejection, source preservation, local/demo disclosure, explicit owner/legal IP review before status changes |
| R49 | Frontend fills a missing API/admin contract with inferred client data     | Medium / Critical   | Typed view models, explicit capability gates, no admin route before authz/read contracts, schema-first review and route tests                                     |

## Riot revalidation schedule

- Before every public release: policies, League docs, API reference, key status, product metadata, and feature inventory.
- Monthly in production: general/League policies and Developer Portal messages.
- Every patch: Data Dragon versions and source compatibility.
- Quarterly: region/active-shard guidance, routing table, retention/privacy terms, and disabled-region readiness.
- Immediately: Riot deprecation, policy, Vanguard, identity, queue, live-client, or legal notice.
- Before the affected milestone: RSO, monetization, verified profiles, AI/live coaching, and companion.

Primary official records are catalogued with classifications and triggers in [RIOT_COMPLIANCE.md](RIOT_COMPLIANCE.md). The M7/M8 policy subset was reverified on 2026-07-16.

Routing, Riot ID lookup guidance, key tiers, and 429 behavior were additionally reverified against the official League, Riot ID FAQ, and Developer Portal pages on 2026-07-15. Classification: **confirmed/changeable**. Revalidate before live adapter implementation, credential configuration, production-key application changes, platform enablement, and every release.

Live Client Data documentation, product/feature audit and monetization rules, RSO prerequisites, and deletion/termination duties were reverified against the official League documentation, general policy, FAQ, and API terms on 2026-07-16. Classification: **documented interface / approval-sensitive feature / confirmed policy and legal boundary**. Revalidate before adding a native transport, changing endpoint/field/manual-input/output inventory, enabling a region, collecting verification evidence, monetizing, changing deletion lineage, or releasing.

## Open blockers

There are no blockers to continued local M1/M2 work or release-gated M3/M4 preparation. External execution gates are:

- Domain/infrastructure accounts for the approval prototype.
- Riot development/personal key for private real-data staging.
- Riot production key for public real-data alpha/beta.
- Managed PostgreSQL plus verified transactional email before application sign-in activation.
- Separate RSO approval for ownership linking.
- Reviewed AI provider/data controls, managed durable cache/budget services, real bilingual evaluation, and current Riot product audit before external generation.
- Explicit live-feature review and Windows signing before companion distribution.
- Rust, MSVC, WebView2/Tauri prerequisites, a reviewed native threat model, and managed relay/device infrastructure before companion implementation can move beyond the review artifact.
- Per-platform route/rate/deletion/monitoring evidence and explicit activation before any M8 region is enabled.
- Riot-audited verification/commerce scope, reviewer and billing/legal infrastructure, plus two optimized measured PostgreSQL months before the corresponding M8 capability can be reconsidered.

## Review protocol

At each milestone exit, update likelihood/impact, close mitigated risks with evidence, add discovered risks, and challenge assumptions. An invalidated high-impact assumption creates a decision record and can stop or rescope the milestone; it must not be silently patched around.
