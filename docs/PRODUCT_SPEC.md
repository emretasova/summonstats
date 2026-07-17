# Product Specification

Status: Approved planning baseline

Last updated: 2026-07-16

## Product promise

SummonStats helps League of Legends players understand observable ranked performance and discover credible champion specialists without pretending to know hidden MMR, intent, invisible game state, or causal strategy. It separates confirmed match facts, statistical estimates, human-authored guidance, and AI explanation in the interface.

## Audiences

- Competitive players from Iron through Challenger seeking profile and match review.
- Champion mains seeking role-specific builds, runes, matchups, and specialists.
- High-elo specialists who want an evidence-based public profile and optional verified links.
- Connected users who later want private progress tracking and coaching.
- Internal analysts/editors who maintain taxonomies, thresholds, guides, verification, and policy controls.

## MVP outcomes

A player can:

1. Select a platform and search for `GameName#TagLine`.
2. View current official Ranked Solo/Duo rank, mastery, last 20 ranked matches, champion/role distribution, builds, runes, and transparent freshness.
3. Open a match to see timeline-supported facts and a small set of deterministic findings.
4. Browse champion-role pages, matchup statistics, and build/rune archetypes with samples, cohorts, patches, confidence, and limitations.
5. Browse region and global specialist leaderboards and open a specialist profile.
6. Switch between English and Turkish on desktop, tablet, and mobile.

Success requires that users can distinguish official Riot facts from SummonStats calculations without reading methodology documentation.

## Scope by release

### Public MVP

- Homepage, legal/disclaimer pages, global navigation, region-aware search.
- EUW1, KR, TR1, and NA1 enabled; every supported platform represented in configuration but feature-flagged.
- Ranked Solo/Duo queue `420` only.
- Public player, match history, match detail, champion-role, matchup, specialist leaderboard, and specialist profile pages.
- On-demand refresh with asynchronous progress and stale-while-revalidate reads.
- Deterministic findings limited to reliable or clearly labeled approximate evidence.
- Internal admin routes for configuration, job visibility, verification, audit, and feature flags.

### Connected product

- Application accounts, saved players/matchups, privacy, export, deletion, and device management.
- Riot-account ownership only after RSO approval.
- Private detailed findings, Performance Score, goals, and weekly improvement summaries.

### Later intelligence

- Provider-independent AI explanations of validated findings.
- Manually verified professional/creator profiles and human-authored guides.
- Windows companion and second-screen sessions after dedicated Riot review.
- Approved free/premium tiers and additional region waves.

## Functional requirements

### Search and identity

- Input is platform, game name, and tag line. Unicode input is normalized for transport without silently changing the visible Riot ID.
- Successful resolution creates or updates a PUUID-centered internal identity and returns an opaque SummonStats public ID.
- URLs may contain a display slug for readability, but the opaque ID is authoritative.
- The UI exposes current Riot ID only and never offers historical-name search.
- Missing, private-by-policy, deleted, rate-limited, stale, and upstream-unavailable states have distinct user messages.

Riot basis: search must retain platform until League active-shard discovery is officially available. See [RC-09](RIOT_COMPLIANCE.md#source-register).

### Player profiles

- Show source freshness independently for identity, rank, mastery, matches, and aggregates.
- Display official tier/LP separately from SummonStats-derived statistics.
- Default match window is 20; users may request 10, 20, or 50 where ingested.
- Public findings are factual/limited. Detailed personal scoring is private and deferred until account ownership is supportable.

### Champion, matchup, build, and rune intelligence

- Champion pages are keyed by champion, role, patch window, rank bracket, and region scope.
- Matchup pages place statistical sections and human-authored strategy in visually distinct containers.
- Build/rune results expose sample, pick rate, raw and adjusted win rate, cohort, source distribution, confidence, and limitations.
- Composition-aware rules are deferred until a versioned, human-maintained champion capability taxonomy exists; Data Dragon tags alone must not be overstated.
- “First recall” is labeled approximate unless purchase timing and supporting normalized facts meet the rule's confidence requirement.
- No recommendation uses “best” without a declared cohort and no result claims causal win uplift.

### Specialist discovery

- Discovery starts from current Master, Grandmaster, and Challenger official ladders.
- Eligibility, category thresholds, prior strength, activity decay, and suppression controls are admin-configurable and versioned.
- Specialist Score is displayed with component explanations and confidence; rank/LP remains official context and a selectable sort.
- Global results explicitly state that they compare observed specialization, not regional strength or general skill.

### Post-game review

The pipeline is:

`Riot match/timeline -> normalized facts -> deterministic rules -> benchmark comparison -> structured findings -> optional AI explanation`

- Every finding includes evidence, time/window, comparison cohort, sample, confidence, rule version, and action.
- The language model never receives authority to establish match facts.
- Unavailable facts are omitted rather than guessed.

### Admin

- `/admin` is part of the web application and requires an allowlisted authenticated identity and authorization role.
- Operators can change versioned thresholds, schedule aggregate rebuilds, replay DLQ jobs, revoke features, review verified-profile evidence, and inspect audit logs.
- Configuration changes do not rewrite historical score snapshots; they create a new methodology/configuration version.

## UX requirements

- Dark-first, premium, dense but readable, restrained radii, minimal gradients, and no chatbot-dominant layout.
- Champion atmosphere and rank accents provide context without copying the League client.
- Each metric state includes loading, fresh, stale, insufficient-sample, upstream-failed, and policy-disabled treatments.
- WCAG 2.2 AA contrast, keyboard navigation, visible focus, semantic landmarks, reduced motion, and touch targets are release requirements.
- AI output, when introduced, appears as an explanation attached to evidence—not as the primary page or data source.

## Non-functional requirements

- Interactive cached reads target p95 under 500 ms; refresh submission targets p95 under 750 ms, excluding Riot processing.
- The API and worker stop or defer work before exhausting known Riot budgets and honor `Retry-After`.
- Jobs are idempotent, deduplicated, observable, and replayable.
- Production must fail closed when credentials or real providers are unavailable; it must never substitute demo data.
- Personal data is minimized, exportable, deletable, and traceable to affected projections.
- Public pages are server-rendered/cacheable where safe and provide canonical locale/URL metadata.

## Product metrics

- Search-to-profile success and time to first useful profile.
- Data freshness and refresh completion rate by platform.
- Percentage of metrics shown with adequate sample/confidence.
- Specialist leaderboard coverage by champion/role/platform.
- Finding usefulness feedback, never used as proof of factual correctness.
- Riot 429/5xx rates, queue delay, DLQ size, and ingestion cost per match.
- Accessibility, Core Web Vitals, and English/Turkish flow completion.

## Release gates

- Fixture prototype may be public only when clearly labeled and isolated from production paths.
- Real-data public alpha/beta requires a Riot production key ([RC-05](RIOT_COMPLIANCE.md#source-register)).
- Ownership verification requires RSO approval ([RC-06](RIOT_COMPLIANCE.md#source-register)).
- Live companion and material feature changes require Riot product metadata/audit review ([RC-02](RIOT_COMPLIANCE.md#source-register)).
- Monetization requires approved/acknowledged status, transformative value, and a free tier ([RC-03](RIOT_COMPLIANCE.md#source-register)).

Implementation note: public contracts, generated clients, and fail-closed UI/provider states may be prepared before approval, but this does not satisfy the real-data release gate. The production-key and product-audit requirements were reverified through the [Riot Developer Portal](https://developer.riotgames.com/docs/portal) and [General Policies](https://developer.riotgames.com/policies/general) on 2026-07-15, classification **confirmed/changeable**, revalidate before public alpha/beta, provider activation, material feature changes, or release.

M7/M8 implementation note: the companion review artifact and expansion evaluators are intentionally non-activating. The browser artifact cannot connect to League, and the API reports fixed disabled capability states. No region, verified claim, paid tier, entitlement, or analytics-store migration is enabled. The [League documentation](https://developer.riotgames.com/docs/lol), [General Policies](https://developer.riotgames.com/policies/general), [FAQ](https://developer.riotgames.com/docs/faqs), and [API terms](https://developer.riotgames.com/terms) were reverified on 2026-07-16, classification **documented interface / approval-sensitive features / confirmed registration, monetization, and deletion boundaries**; revalidate before any native transport, field/input/output change, platform activation, verification evidence intake, monetization, storage migration, or affected release.
