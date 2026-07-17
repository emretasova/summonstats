# Security and Privacy

Status: Security baseline

Last updated: 2026-07-16

## Security objectives

- Protect Riot, RSO, infrastructure, email, storage, AI, and signing credentials.
- Prevent public/internal identifier leakage, unauthorized account linking, admin abuse, queue exhaustion, and companion pairing takeover.
- Minimize personal/live data and provide verifiable export, deletion, suppression, and revocation.
- Preserve data provenance so a displayed fact or aggregate can be audited and removed.
- Fail closed when authorization, policy, schema validation, or upstream credentials fail.

## Trust boundaries

- Browser and companion are untrusted clients.
- API is the only public gateway to durable product data and mutations.
- Workers have source/storage access but no user-facing session authority.
- Admin capabilities are high-risk and independently authorized/audited.
- Riot, email, monitoring, analytics, AI, and hosting providers are external processors/dependencies.
- Local Game Client HTTPS is a narrow companion-only source; it is not a general permission to inspect the machine.

## Secrets and cryptography

- Server secrets live in per-environment managed secret stores and typed server-only configuration.
- Never expose a Riot API key in browser JavaScript, source control, preview logs, fixtures, analytics, exports, or desktop binaries.
- Encrypt RSO/refresh tokens and restricted identifiers with managed envelope keys; version ciphertext and support rotation.
- Hash magic-link, deletion, export, pairing, and short-code tokens with keyed hashes where server lookup is needed; tokens are random and single-use.
- Use TLS for external traffic and WSS for live relay. Apply HSTS in production.
- Companion credentials use Windows Credential Manager; update artifacts/manifests are signed.

Riot requires HTTPS and API-key confidentiality. Source: [Riot general policy](https://developer.riotgames.com/policies/general), verified 2026-07-14, classification **confirmed security policy**, revalidate before deployment and every release.

Local Riot mode keeps the developer key exclusively in the worker environment, rejects whitespace/partial keyrings, binds the API to `127.0.0.1`, requires unauthenticated loopback Redis, writes restricted raw payloads only below the Git-ignored local root with restricted file mode where supported, and cannot start under `NODE_ENV=production`. PUUID and Riot match ID are immediately converted to versioned AES-256-GCM envelopes and domain-separated HMAC lookup hashes before normalized persistence; the current PUUID-only path does not require or persist an encrypted platform summoner ID. The API/web never receive the Riot key or raw upstream identity.

## Application security

- Validate all inputs/outputs with schema and use parameterized Drizzle queries.
- Encode output by context and apply a restrictive CSP; champion/editorial HTML is sanitized or rendered from structured blocks.
- SameSite, Secure, HttpOnly session cookies; CSRF protection for mutations; OAuth state/nonce and exact redirect allowlist.
- Login, search, refresh, export, deletion, admin, pairing, and WebSocket endpoints have identity/IP/device-aware abuse limits.
- Use opaque public IDs; never expose PUUID or any legacy encrypted summoner identifier in URL, telemetry, client-visible cache keys, or responses.
- Prevent SSRF by allowlisting Riot/Data Dragon/storage hosts; no user-provided upstream URLs.
- Validate uploaded verification evidence by size/type, malware scan, private storage, signed access, and retention.
- Dependency, secret, container, and license scanning gate releases; lockfiles and build provenance are mandatory after initialization.

## Authentication and authorization

- Auth.js magic links authenticate application identities; normalized email is not public profile identity.
- Sessions are revocable with rotation and risk-based reauthentication for export/deletion/admin/device actions.
- Explicit role grants and permission checks on every admin API. Hide UI is not authorization.
- Admin access starts with an email allowlist, MFA-capable provider before public production, and separate production authorization.
- `owned` Riot account links require RSO evidence. Public search/save/follow cannot produce ownership.
- Linking handles account already linked, subject mismatch, revoked RSO, replay, and concurrent-link races transactionally.

Implemented M4 preparation: email authentication is off unless `AUTH_MODE=email` and all server-only origin, secret, database, sender, and email-provider values pass validation. Auth responses and every account API response are `no-store`; the default API session resolver returns no actor. Database sessions can be revoked, verification identifiers must be normalized, account and privacy responses use opaque IDs, and an OAuth-provider check prevents storing an RSO or other OAuth account in the current migration. This is infrastructure preparation, not a deployed authentication or ownership flow.

Implemented service controls: API account data separately defaults to disabled. Database mode resolves exactly one allowlisted Auth.js session cookie, rejects bearer/duplicate/invalid cookie credentials, and requires an active unexpired database session. Account mutations require an exact configured HTTPS web origin; privacy mutations additionally require a bounded idempotency key that is scoped with internal user ID and request type before SHA-256 persistence. Deletion submission transactionally marks lifecycle pending and revokes all sessions/devices before returning. Saved-content endpoints allow only `saved`/`followed` and cannot write `owned`.

Implemented BFF controls: `ACCOUNT_BFF_MODE` separately defaults to disabled and enabled mode requires a ready email-auth boundary plus a clean API origin. The proxy accepts only documented user account path/method combinations, including owner export download, forwards exactly one valid Auth.js session cookie, rejects cross-origin mutations, accepts only bounded JSON for mutations, requires a privacy idempotency key, drops unrelated headers/cookies, disables caching, limits upstream time, and sanitizes failures. It does not proxy the admin DLQ operation. The bilingual UI shows disabled/misconfigured states without fictional account data and never exposes an RSO action. Managed Redis race/restart/load evidence and managed-service browser/CSRF/load evidence remain required before activation.

Implemented session/device controls: the API session actor retains the validated token only long enough to delete the exact current session during logout. A successful BFF logout expires only that selected host cookie; failure leaves it intact. Active-device responses contain opaque ID/display/timestamps only, and revocation is constrained by both user ID and device ID. Device registration/pairing remains unavailable, so no UI can mint a credential. Budgeted mutations, including admin DLQ replay, use hashed-subject global and per-operation windows through an injected atomic-store contract; explicit Redis mode performs one validated Lua operation per fixed window, and absence, error, or partial wiring fails closed. Logout is exempt so account access can be terminated during a Redis incident. Budget diagnostics expose only version, operation, scope, outcome, and bounded retry evidence through a provider-independent channel; the recorder receives no user, subject hash, key, credential, URL, request, or store error, and recorder failure is isolated from enforcement. Managed Redis distributed race/server-restart/load execution, a reviewed telemetry exporter, and managed browser proof still block activation.

Implemented privacy-worker controls: the database stores domain-separated hashes rather than random execution/dispatch tokens, requires matching unexpired leases for every state transition, recovers stale claims, persists bounded retry availability, and creates one sanitized DLQ row only on terminal failure. The workflow extends the active lease before and during external work; lost-heartbeat completion remains fenced. `PRIVACY_WORKER_MODE=live` requires complete PostgreSQL, TLS Redis, private Supabase storage, rotation-capable keyring, interval, and concurrency configuration before it creates publisher/processor connections. It polls the durable outbox, validates exact queue delivery evidence, runs bounded maintenance concurrency and expiry cleanup, emits identifier-free lifecycle events, and shuts down without accepting new work. Managed restart/failover/load evidence remains an activation gate.

Implemented artifact and deletion controls: export snapshots use an explicit schema and exclude session tokens, auth identities, device key hashes, PUUIDs, and internal job IDs. Gzip bytes are encrypted with AES-256-GCM using authenticated request ID, expiry, and key version; private storage sees only ciphertext. Downloads require the owning active session, validate database metadata, expiry, envelope authentication and plaintext hash, and return `no-store`, `nosniff` gzip attachments. Cleanup deletes storage before clearing its durable reference. Account purge deletes every export first, then transactionally removes direct authentication/account content, scrubs the retained user row, writes suppression before verified Riot identity deletion, schedules versioned rebuilds, and records idempotent audit evidence. Verified Riot GDPR work accepts only a restricted lookup hash and verification reference, never raw PUUID. Deletion requests are unique per subject and complete only after rebuild success where a retained account existed.

Implemented privacy-dispatch/replay controls: dispatch and execution use separate domain-separated token hashes and bounded attempt schedules. The outbox publishes only opaque request ID, fixed hashed idempotency identity, method version, and job type/priority; raw lease tokens, user IDs, email, and external error messages are excluded. Publish retry always uses the same BullMQ job ID. If a consumer races ahead of PostgreSQL acknowledgement, it proves the delivered key during the active dispatch lease and atomically records the receipt. Dead letters expose an opaque `dlq_` ID; replay requires session authentication, exact-origin mutation evidence, an atomic rate budget, and an active database `admin` grant. It creates one new idempotent durable job and an immutable fixed-reason audit record without exposing the replay job's internal ID. Managed duplicate-delivery/publish-ack crash and backup-restore evidence remain required.

M5 privacy boundary: the statistical package still accepts no application-user, email, PUUID, Riot ID, session, credential, or raw source payload. Performance Score output is physically fixed to private. The worker uses opaque owner/player references and the database repository rechecks an active, unrevoked `owned` relationship with `rso` evidence inside the publication transaction. API/BFF reads and goal writes require the active application session; score, current goal value, achievement, evidence and visibility cannot be supplied by the browser. `account-export-v2` explicitly serializes reports, detailed findings/evidence, scores, goals, and weekly summaries without internal IDs/PUUID; purge explicitly deletes owner reports/goals/summaries and cascades findings/scores before owned Riot identity removal. Authorization, replay, export and purge are covered by PGlite/API/BFF tests. No public analysis endpoint exists, and adding one requires a separate privacy/security decision.

M6 privacy/security boundary: the AI package accepts only bounded structured findings/evidence/limitations and allowlisted actions, never a user prompt, user/email/PUUID/Riot ID, session/device identifier, credential, raw Riot payload, or provider-controlled URL. Request policy rejects identity/credential markers, URLs, prompt injection and unsafe control text before provider invocation; response policy rejects unknown fields, unreferenced facts/numbers/actions, unsafe gameplay claims, identity profiling and oversized output. The generic adapter is exact-HTTPS-endpoint allowlisted, disables redirects, bounds media type/body, and keeps its bearer token server-only. Runtime defaults to disabled and requires explicit locale/percentage rollout, a recorded provider privacy review, and injected durable cache/budget adapters before enabled mode can exist. Repository/worker requests use opaque IDs, recheck active RSO-backed ownership and source confidence/hash, persist only hashed expiring lease tokens, and fence every result/retry. `account-export-v3` includes structured owner explanations and safe version/usage metadata but no prompt, provider credential, PUUID, or internal row/job ID; purge cancels queued work, clears leases, and removes explanations. Provider no-training/no-retention terms, data region/subprocessors/abuse logs, managed replica concurrency/outage behavior, and deployed client-bundle/log/telemetry evidence remain activation gates.

M7 review security boundary: companion-core has no network, filesystem, process, Tauri, credential-store or relay import. It drops upstream identity/abilities/unknown fields, accepts only closed self/team inputs, scans normalized/relay state for prohibited tracking concepts, bounds polling to at most 1 Hz, reduces failures to one safe code and deletes transient state after ten minutes. Pairing primitives return a 128-bit ticket once and retain only a 64-character hash with five-minute/single-use semantics; no persistent ticket/device/session endpoint exists. The bilingual review app has `connect-src 'none'`, no local adapter and a runtime state that fixes every native/relay/pairing capability false. Native certificate, capability, credential, update, relay and pairing security require a new post-Riot-review threat model and tests.

M8 review security boundary: platform activation is configuration-only and requires explicit approval/route/budget/deletion/monitoring/policy/previous-wave evidence. Verified-profile eligibility requires manual reviewer RBAC, minimized evidence retention, consent, appeal/revocation and automated identity matching disabled; no evidence is collected. Paid tiers have no price, checkout, webhook, billing key or entitlement. The store evaluator reads aggregate monthly metrics and cannot provision, copy or delete data. Any future activation must join account export/deletion/suppression/audit lineage before release.

Auth.js implementation references: [Next.js installation](https://authjs.dev/getting-started/installation?framework=Next.js), [email providers](https://authjs.dev/getting-started/authentication/email), [Drizzle adapter](https://authjs.dev/getting-started/adapters/drizzle), and [protecting resources](https://authjs.dev/getting-started/session-management/protecting), verified 2026-07-15, classification **current implementation documentation**, revalidate on every Auth.js/adapter upgrade and before enabling email authentication.

RSO is available only after approved production application/RSO access. Sources: [Riot FAQs](https://developer.riotgames.com/docs/faqs) and [Riot League documentation](https://developer.riotgames.com/docs/lol), reverified 2026-07-15, classification **confirmed approval gate**, revalidate when production/RSO access is granted, before adding a provider or ownership language, and before release; follow Riot's then-current approved integration instructions.

## Privacy model

### Public by design

- Current Riot ID, enabled platform, official public ranked data, public ranked match facts, versioned aggregate/specialist results, and manually verified opt-in social links.
- Public does not mean immutable or exempt from deletion/suppression.

### Private by default

- Application account/email, ownership evidence/tokens, saved items, detailed reports, Performance Score, goals, weekly summaries, devices, live sessions, exports, deletion cases, and admin evidence.

### Never collect or expose

- Riot password, process memory, packets, hidden MMR, real-world identity inference, automatic social matching, historical Riot ID directory, hidden enemy data, or gameplay input.

## Retention and deletion

- Follow [DATA_MODEL.md](DATA_MODEL.md) retention defaults and minimize each provider payload.
- Provide user-facing account export/deletion and a public contact path for indexed Riot-data requests.
- Process Riot-provided GDPR identifiers through a restricted operations workflow.
- Deletion immediately suppresses reingestion, revokes sessions/devices/tokens, removes direct records/objects/caches, and schedules projection rebuilds.
- Audit contains request/state/timestamps without retaining deleted public identifiers unnecessarily.
- Test deletion across database, Redis, object storage, CDN, search index, telemetry, exports, AI traces, and backups/restore procedures.
- On Riot API license termination, cease access and delete Game Information as required.

Official basis: [Riot API terms](https://developer.riotgames.com/terms), verified 2026-07-14, classification **confirmed legal terms**, revalidate before launch, privacy implementation, legal changes, and termination response.

## Logging and telemetry

- Use request/job/opaque resource IDs; redact authorization, cookies, secrets, email, Riot ID, PUUID, raw payloads, pairing codes, device credentials, and local paths.
- Sentry/PostHog privacy filters run before transmission; production sampling and retention are documented.
- Product analytics require consent where applicable and cannot be required for core service.
- Security audit events are append-only/access-controlled and include actor, action, target class/opaque ID, result, request ID, and change summary.
- Never log full admin evidence or AI prompt bodies by default.

## Companion security

- Minimal Tauri capability allowlist; no shell, general filesystem, memory inspection, arbitrary network origin, or input automation.
- Pairing ticket is 128-bit random, five-minute, hashed, single-use, same-user confirmed, and rate-limited.
- Device/session credentials are audience/device bound, short-lived/revocable, and stored in OS credentials.
- Live state in Redis has hard TTL and is deleted at game end plus ten minutes.
- Policy kill switch can disable a rule, source field, app version, relay, or entire companion.
- Threat tests cover QR leakage, brute force, replay, stolen device, cross-account pairing, MITM, downgrade, update compromise, and stale-state recommendations.

## Threat scenarios and controls

| Threat                                  | Primary controls                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| Riot key leak                           | Server-only imports, secret scan, redaction, rotation, no desktop key                      |
| Search/refresh scraping exhausts budget | IP/account quotas, async jobs, dedupe, cached reads, shared budgets                        |
| Duplicate ingestion corrupts aggregates | Unique idempotency keys, transactions, projection watermarks                               |
| Admin configuration tampering           | Strong auth/RBAC, validation, two-person approval for critical policy/score changes, audit |
| Ownership hijack                        | RSO-only evidence, state/nonce, exact redirect, transactional uniqueness, revoke           |
| PUUID privacy leak                      | Restricted/encrypted storage, opaque IDs, telemetry filters                                |
| Deletion followed by rediscovery        | Suppression tombstone before deletion and discovery checks                                 |
| Malicious editorial content             | Structured editor, sanitization, CSP, reviewer workflow                                    |
| Fixture shown as real                   | Build/provider invariants, prominent demo banner, production fail-closed                   |
| AI invention                            | Strict evidence references, schema validation, deterministic fallback                      |
| Live unfair advantage                   | Field allowlist, policy tests, no enemy memory/cooldowns/input, Riot review                |

## Incident response

1. Triage severity, contain via key rotation/feature flag/queue pause/deployment rollback where safe.
2. Preserve sanitized audit evidence and identify affected data/users/providers.
3. Notify provider/Riot/user/regulator according to contracts and applicable law.
4. Eradicate cause, rebuild from trusted versions, validate deletion/suppression if needed.
5. Document timeline, impact, corrective tests, and policy/decision updates.

Run tabletop exercises before public launch and annually for Riot-key compromise, database exposure, malicious admin, deletion failure, and companion update compromise.

## Release checklist

- [ ] Threat model updated for changed surfaces.
- [ ] Authorization and data-classification review complete.
- [ ] Secret/dependency/container scans pass.
- [ ] Abuse/rate-limit, CSRF/XSS/SSRF, session, and admin tests pass.
- [ ] Logs/telemetry inspected for restricted values.
- [ ] Export/deletion/suppression and backup-restore deletion drills pass.
- [ ] Production credentials rotated/configured; least privilege verified.
- [ ] Required Riot feature/RSO/live approvals recorded.
