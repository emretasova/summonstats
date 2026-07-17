# Data Model

Status: Logical model; initial M2 physical schema implemented

Last updated: 2026-07-16

## Physical implementation status

The additive Drizzle history now contains migrations `0000`–`0012`. Migrations `0000`–`0009` establish identity, source, jobs, application accounts, privacy, analysis, and AI projections; `0010` adds normalized match/timeline and public aggregate projections; `0011` adds opaque durable refresh status; and `0012` removes the obsolete Champion Mastery level-10 check while retaining non-negative integer validation. The schema enforces opaque public identifiers, all-platform membership, queue `420`, hashed idempotency/suppression/lease/source-window/input/cache keys, normalized email identifiers, saved-versus-owned evidence rules, bounded export metadata, private-only analysis/explanation visibility, hard confidence/sample gates, lifecycle states, uniqueness, foreign keys, and operational indexes.

Restricted identifier columns are deliberately named as ciphertext/lookup-hash fields. The local runtime implements a single-version authenticated-encryption adapter; production still requires managed KMS rotation. Raw PUUIDs must never be written into normalized identifier columns. Match, participant, timeline, item-path, champion-role, matchup, and specialist projections are physical and were exercised with one private queue-420 local ingestion. The Auth.js-compatible OAuth account table still rejects providers until a separately reviewed provider migration; email sessions and verification tokens do not imply Riot ownership, and personal analysis remains inactive without approved RSO ownership.

The schema is code-first and migration-controlled. `pnpm db:check` validates migration history, while `pnpm test:database` applies all thirteen migrations to ephemeral PGlite and checks identity/platform persistence, current nullable legacy summoner columns, mastery levels above 10, durable job/suppression uniqueness, account ownership evidence, disabled OAuth, encrypted-export metadata, direct-data purge, verified Riot deletion, rebuild completion, authorized DLQ replay, owner-only M5 publication, goal evaluation, benchmark idempotency, owner-only M6 request/deduplication/lease/fencing, and complete export/purge. Local PostgreSQL has applied `0012`; production migration, backup, and restore drills still require an owner-configured managed environment.

The M4 repositories implement active Auth.js session lookup/logout, private account/preferences/device/saved-content operations, transactional privacy submission, fenced outbox dispatch/execution with heartbeat, versioned export metadata, owner-only artifact lookup, expiry cleanup, idempotent direct-data purge, suppression, rebuild scheduling, verified Riot deletion, and admin-authorized DLQ replay. Device/export responses expose no credential, key hash, PUUID, or internal job ID. A deletion request immediately revokes sessions/devices; purge deletes external artifacts first, then removes authentication identities/tokens, preferences, roles, saved content, devices, and Riot links, replaces email/name/image with a non-personal deletion alias/nulls, and retains only the minimum request/audit lineage. Verified owned Riot accounts and verified Riot deletion subjects produce domain-separated suppression tokens before direct Riot identity facts are removed. Deletion completion requiring projection work remains `rebuilding` until a successful versioned rebuild job is recorded.

## Modeling rules

- PUUID anchors a Riot account internally; opaque UUID/ULID identifiers are exposed publicly.
- Riot identity, application authentication, and proved ownership are separate concerns.
- Source snapshots are append-only where history matters; current lookup fields are explicit projections.
- Raw payloads, normalized facts, aggregates, findings, and scores are different layers with independent versions and retention.
- Every derived row records method/configuration version and source watermark.
- Deletion lineage must identify direct rows, projection inputs, caches, exports, and object keys.

## Identity and access

### `application_user`

Physical in migration `0001`: internal UUID, opaque `usr_` public ID, normalized private email and Auth.js profile fields, locale, timezone, lifecycle state, and created/updated/deleted timestamps. It contains no Riot password or implied Riot ownership.

### `auth_identity`

Physical Auth.js adapter shape in migration `0001`, but every real OAuth provider is currently rejected by a database check. Email magic-link authentication uses separate verification-token and revocable session tables. A future approved OAuth/RSO adapter requires an additive migration plus managed token encryption; admin roles remain separate grants.

### `riot_account`

Internal Riot account ID, encrypted/restricted PUUID, opaque public player ID, current Riot game name/tag line, identity refresh time, discovery state, deletion/suppression state. Old Riot IDs are overwritten rather than retained as a public history.

### `riot_platform_account`

Riot account ID, platform enum, profile icon, summoner level, and last resolved time. Nullable encrypted-summoner-ID columns remain only for legacy migration compatibility and are not required or populated by the current PUUID-only ingestion path. Unique on `(riot_account_id, platform)`.

### `user_riot_account_link`

Physical in migration `0001`: user, Riot account, relationship (`saved`, `followed`, `owned`), evidence type/reference, verified/revoked timestamps, and uniqueness per user/account. A database check permits `owned` only with `rso` evidence and a verification timestamp; saved/followed relationships require no evidence and no verification timestamp. Since RSO is not implemented, current product code cannot create a verified ownership relationship.

### Administration

`role_grant`, `verified_profile`, `verified_social_link`, `admin_configuration`, `feature_flag`, and `audit_log`. Verification records include reviewer, evidence reference, expiry/review date, and status; social links are opt-in.

## Source snapshots

- `rank_snapshot`: platform account, queue, tier/division/LP, wins/losses, observed time, source version.
- `mastery_snapshot`: platform account, champion, mastery values supplied by source, observed time.
- `static_data_version`: game/Data Dragon version, locale, checksum, source URL, retrieval status/time.
- `source_object`: endpoint family, route/cluster, safe object key, checksum, captured time, expiry, parser status/version, schema hash. Never stores an API key/header.

Official identity guidance favors PUUID and Riot ID-facing search; the current official reference exposes SUMMONER-V4 and LEAGUE-V4 PUUID routes. Sources: [Riot League documentation](https://developer.riotgames.com/docs/lol), [SUMMONER-V4 by PUUID](https://developer.riotgames.com/apis#summoner-v4/GET_getByPUUID), and [LEAGUE-V4 entries by PUUID](https://developer.riotgames.com/apis#league-v4/GET_getLeagueEntriesByPUUID), verified 2026-07-16, classification **confirmed current identity and endpoint guidance**, revalidate before endpoint/schema migrations and every release.

## Matches and normalized facts

### `match`

Opaque match ID, upstream match ID stored as restricted source identifier, regional cluster, queue, map/mode, game version, start/end/duration, ingestion/parser version, normalized status, source object references. MVP accepts queue `420` only.

### `match_participant`

Match, participant slot, Riot account where resolvable, champion, team, source role fields, normalized role and role confidence, win, end-state stats used by approved analytics, and participant/source version. Unique on `(match_id, participant_slot)`.

### `timeline_frame`

Match, frame minute/timestamp, participant slot, approved economy/combat/position state needed by deterministic rules. Store only required normalized fields; do not clone entire raw JSON into PostgreSQL.

### `timeline_fact`

Match, participant, fact type, timestamp/window, typed values, related participant/team/objective/item, reliability class, evidence reference, normalizer version. Examples include item purchase, skill level, ward action, champion kill, objective result, and frame economy delta only when the official payload establishes them.

M5 is physical in migration `0008`: `benchmark_snapshot` requires both raw and effective sample counts of at least 500 and stores its cohort/distribution/version/watermark; `analysis_report` is unique per owner/player/source-window/version and fixed private; `structured_finding` stores versioned evidence and limitations; `performance_score_snapshot` has mutually constrained computed/suppressed lifecycles; `improvement_goal` stores bounded rolling windows and source-finding references; and `weekly_summary` is unique per owner/player/period/method. Repository publication verifies active RSO-backed ownership transactionally, is replay-safe, updates eligible rolling goals, and writes audit evidence. `account-export-v2` includes these rows, while account/Riot purge removes them through explicit deletion and cascades before retained minimized lineage is completed.

M6 is physical in migration `0009`: `ai_explanation` is private and links owner, Riot account, completed analysis report, and one to eight selected finding IDs. It stores canonical input/cache hashes, prompt/provider-policy/response-schema versions, exact structured output or fallback, safe provider/model/usage metadata, bounded attempt/availability state, and only a hash of its expiring claim token. Owner/input/version uniqueness makes duplicate submission harmless; claim/completion/failure require current RSO-backed ownership and lease fencing. `account-export-v3` includes the structured owner result, while account/Riot purge cancels related queued/running jobs and removes explanations before retained minimized lineage completes.

### Derived path tables

`item_purchase`, `build_path`, `rune_configuration`, and `champion_role_assignment`. Build paths preserve purchase order and transformations; role assignments record method and confidence rather than overwriting source ambiguity.

## Analytics and ranking

- `matchup_aggregate`: champion, role, opponent, region/rank/patch cohort, raw counts, adjusted metrics, effective sample, method version, watermark.
- `build_aggregate` and `rune_aggregate`: scenario/cohort keys, source distribution, pick/win counts, adjusted values, sample/confidence, method version.
- `benchmark`: metric definition, cohort key, distribution/sketch, sample, patch window, generated time/version.
- `otp_classification`: Riot account, champion, role, category, eligibility evidence, activity state, config version, valid interval.
- `specialist_score_snapshot`: components, final score, confidence components, rank context, cohort, method version, calculation time.
- `leaderboard_entry`: board key, score snapshot, official rank sort fields, position, generated time. It is a projection and may be rebuilt.
- `recommendation_result`: query/scenario key, candidate paths, evidence envelopes, source distribution, reason/limitations, method version, expiry.

Aggregates store sufficient additive counts and source watermarks to rebuild or subtract eligible inputs. Display-ready values are denormalized projections; raw evidence remains normalized.

## Analysis and personal progress

- `analysis_report`: match/user scope, visibility, source watermark, analysis version, status, created/expired timestamps.
- `structured_finding`: report, rule/type/category/severity, time/window, evidence JSON schema, comparison cohort, sample, confidence, repeat count, action, rule version.
- `performance_score_snapshot`: private owner, match, category components, percentile, cohort, sample/confidence, calculation version.
- `improvement_goal`: user, category/behavior, target, schedule, status, source finding references.
- `weekly_summary`: user, covered window, structured deterministic inputs, version.
- `ai_explanation`: private owner/report/finding references, locale/tone/detail, canonical hashes, prompt/provider/schema versions, validated output or fallback, safe usage, status, availability, attempts, and hashed expiring lease.
- `saved_player`, `saved_matchup`, and user preference tables.

Detailed reports and Performance Score default to private. AI output is stored separately from facts and can be regenerated without changing deterministic evidence.

## Companion and commerce

- `companion_device`: user, opaque device ID, public key/credential reference, platform/app version, created/last seen/revoked timestamps.
- `pairing_ticket`: hashed one-time token, user/device/session intent, five-minute expiry, consumed time; Redis-primary and optionally audit metadata only.
- `live_session`: opaque session, user/device, start/end/expiry/status; state itself is ephemeral in Redis.
- `manual_live_event`: only approved self/team event type, session-relative time, user-authored flag; deleted at session cleanup unless explicitly converted to a personal note.
- `subscription_state`: provider-neutral customer/entitlement/status/period; deferred until monetization approval.

## Job and operations model

- `job_run`: opaque `sts_` status ID, job type, idempotency key, trigger, priority, entity/window, source budget, independent bounded dispatch/execution attempts, availability times, hashed leases, BullMQ receipt, status times, and safe error evidence.
- `ingestion_cursor`: source/entity, last successful time/ID, watermark, version.
- `dead_letter`: original job reference, terminal category, attempts, payload reference, resolution/replay audit.
- `deletion_request`: source, subject lookup, verification, requested/completed times, stage status.
- `suppression_tombstone`: keyed one-way subject token, reason class, created/expiry policy; access restricted.
- `projection_lineage`: projection/version, input partition/watermark, rebuild state.

## Normalized versus denormalized

Normalize:

- Identity/platform relationships, matches, participants, timeline facts, source objects, authentication/ownership, configuration versions, findings, and audit/deletion lineage.

Denormalize:

- Profile summaries, current rank, champion-role aggregates, leaderboards, build/rune/matchup cards, freshness summaries, and benchmark distributions. These are versioned, replaceable projections.

Cache:

- Public response envelopes, refresh status, rate budgets, distributed locks, feature flags, and live state. Cache is never the only durable source for completed ingestion or deletion audit.

## Retention

| Data                                 | Default retention                                        | Reason/action                                                         |
| ------------------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------- |
| Raw match/timeline source objects    | 30 days, compressed                                      | Parser recovery and audit; lifecycle delete                           |
| Normalized ranked match/facts        | While product has lawful/policy basis and source license | Aggregate rebuild and history; delete/suppress as required            |
| Current Riot ID/platform identity    | Active use plus deletion policy                          | Update in place; no public name history                               |
| Rank/mastery snapshots               | 24 months initially                                      | Trend support; review cost/privacy annually                           |
| Aggregates/method snapshots          | Indefinite while valid                                   | Recomputable; purge obsolete versions after reproducibility window    |
| Live snapshots/manual session events | Game end + 10 minutes                                    | Ephemeral by design                                                   |
| Pairing tickets                      | 5 minutes; audit metadata 90 days                        | One-time security control                                             |
| Security logs                        | 90 days                                                  | Incident response; redact identifiers                                 |
| Admin audit                          | 12 months                                                | Accountability; restrict access                                       |
| Export artifacts                     | 24 hours                                                 | User download then lifecycle delete                                   |
| AI transient provider trace          | 30 days maximum, preferably disabled                     | Debug/cost with redaction; saved explanation follows report retention |

Retention is an internal default, not a Riot guarantee. Riot deletion/termination requirements override it. Official basis: [Riot API terms](https://developer.riotgames.com/terms), verified 2026-07-14, classification **confirmed legal terms**, revalidate before privacy implementation, launch, or legal-policy change.

## Deletion flow

1. Verify the request source or receive Riot-provided identifiers.
2. Resolve restricted PUUID/platform identifiers and immediately create a suppression tombstone.
3. Revoke ownership links, devices, sessions, exports, and AI jobs.
4. Delete/directly anonymize identity, personal settings, reports, raw objects, and caches according to policy.
5. Mark impacted normalized partitions and aggregates for rebuild/removal.
6. Complete rebuilds, record restricted audit evidence, and notify the requester where applicable.
7. Contract-test that discovery and search cannot reingest the tombstoned subject.

## Physical design expectations

- UUIDv7/ULID-style opaque primary IDs; timestamps stored in UTC.
- Enums/check constraints for platform, cluster, queue, visibility, reliability, and statuses.
- Unique keys enforce source idempotency and snapshot versions.
- Index read paths by opaque public ID, platform/current identity lookup, match start, participant/account, aggregate cohort, and job status/schedule.
- Plan monthly partition keys for `match`, `match_participant`, and high-volume facts even if initial deployment uses unpartitioned tables.
- Use JSONB only for bounded evidence/config schemas validated in application code; never make raw Riot JSON the primary model.
- Encrypt restricted identifiers/tokens using managed keys and support rotation.
