# Companion Architecture

Status: Review preparation implemented; native/live functionality approval-gated

Last updated: 2026-07-16

## Product boundary

The first desktop release is Windows-only, built with Tauri 2, React, TypeScript, and minimal Rust. It is a separate window/second-screen source, not an in-game overlay. It observes documented local data, minimizes relay state, and offers up to three alternatives—safe, tempo, aggressive—without selecting actions or automating input.

No native Game Client adapter, Tauri bridge, pairing/relay service, signed binary, or public distribution begins until Riot reviews the exact endpoints, state fields, manual inputs, recommendation examples, retention, and user flow. The implemented browser review fixture and connection-free domain core cannot connect to League or a relay.

## Implemented review boundary

- `@summonstats/companion-core` accepts injected unknown fixtures and persists only game mode/time/map plus active-player level, own gold, health and resource values. Identity, abilities, opponent/player list, events, cooldowns and unknown upstream fields are excluded.
- Manual inputs are a closed eight-value self/team enum. A recursive policy check rejects enemy/opponent/jungler, fog/unseen/hidden, cooldown/respawn/recall-timer, location/position tracking and target concepts from state and relay deltas.
- The poll-controller port permits 1000–2000 ms intervals, defaults to one second, emits one fixed unavailable error, and removes transient state ten minutes after game end. It has no concrete localhost transport.
- Rules return zero to three safe/tempo/aggressive alternatives from own state and declared manual conditions, with risk/confidence/limitations and an explicit player-decision limitation.
- Relay deltas contain only monotonically increasing sequence, freshness, approved game/self values and closed manual conditions.
- Pairing primitives require exactly 16 random bytes, five-minute expiry, hash-only storage and single-use consumption. No database record, API ticket endpoint, device credential or WebSocket namespace is active.
- `apps/companion` is an English/Turkish Vite review fixture. Its CSP uses `connect-src 'none'`; runtime accepts only `review_fixture` and exposes Game Client, relay, pairing, Tauri and distribution as false.
- `GET /v1/system/companion-capability` publishes the fixed disabled state plus the proposed `/liveclientdata/gamestats` and `/liveclientdata/activeplayer` review inventory.

## Permitted source plan

- Poll documented local Game Client Live Client Data endpoints over `https://127.0.0.1:2999` while a match is active.
- Prefer the smallest documented subsets needed rather than `/allgamedata`.
- Use the Riot-provided root certificate/appropriate local TLS handling; do not proxy or intercept game traffic.
- Avoid League Client API/LCU as a production dependency because Riot documents it as unsupported.
- Do not read process memory, inject, intercept packets, use OCR as primary data, manipulate game files, bypass Vanguard, or embed the Riot API key.

Official source: [Riot Game Client and Live Client Data documentation](https://developer.riotgames.com/docs/lol), reverified 2026-07-16, classification **documented local interface plus explicitly unsupported LCU and approval-sensitive product behavior**, revalidate before native adapter development, every new endpoint/field/manual input/rule/relay behavior, every release, and after client/Vanguard changes. Riot also requires new product features to be registered/audited: [Riot general policy](https://developer.riotgames.com/policies/general), reverified 2026-07-16, classification **confirmed product-audit and game-integrity policy**, same triggers.

## Local lifecycle

The following lifecycle remains proposed and unimplemented until Riot review:

1. Companion starts minimized to its own window/tray and attempts the local game-stats endpoint with capped backoff.
2. A valid active match starts a local session and 1 Hz polling loop.
3. Adapter validates a pinned/versioned local schema and normalizes only approved fields.
4. Rules run locally for the desktop view; optional minimized deltas go to the relay.
5. Local endpoint disappearance enters a short reconnect grace period, then ends the match session.
6. State is deleted at end plus ten minutes; only explicit user-authored personal notes persist.

Polling is configurable between 0.5 and 1 Hz but defaults to 1 Hz. Polling pauses when the app sleeps and never accelerates in response to game events.

## Proposed state model

The implemented first review inventory is intentionally narrower than the eventual target: game time/mode/map plus the active player's level, gold, health, and resource values. It drops champion identity, summoner/Riot identity, items, runes, abilities, cooldowns, player lists, events, and every unknown field. Any broader target below requires a new fixture/schema/policy test and explicit Riot review before implementation:

- Game time/mode/map and session lifecycle.
- Active player's champion, level, current health/resource/gold, owned items, own runes/abilities, and own observable scores only where documented and explicitly approved.
- Team objective events only when the documented event stream and policy review permit them.
- User-authored self/team conditions such as ahead/behind, lane priority/no priority, need recall timing, being frozen, and team secured/lost a named objective.

Excluded manual controls include enemy jungler seen top/bottom and lane opponent recalled because retaining those observations can become session-specific enemy tracking. Enemy spell/ultimate cooldown, unseen position, jungle camp, and automatic recall timers are prohibited. None of the broader target fields or controls is present in the current runtime capability.

## Recommendation contract

Each result contains zero to three alternatives:

- `safe`, `tempo`, `aggressive` intent.
- Required observable/user-entered conditions.
- Risk level and short deterministic reason.
- Confidence and data freshness.
- Limitations and rule version.

Rules use current approved self/team state, static precomputed matchup/build knowledge, and explicit user inputs. They do not choose for the player, send input, track a target after evidence expires, or infer fog-of-war state. When evidence is insufficient the correct output is no recommendation.

## Pairing and relay

- An authenticated companion requests a cryptographically random 128-bit pairing ticket valid for five minutes.
- QR/short-code representation carries only the relay origin and opaque ticket; store only a keyed hash server-side.
- The second-screen browser must authenticate as the same application user and confirm device details.
- Ticket consumption is atomic and single-use; issue a revocable device credential stored in Windows Credential Manager.
- A match live-session token is audience-bound, device-bound, short-lived, and capped at two hours.
- Use WSS; relay only normalized deltas with monotonically increasing sequence and freshness time.
- Redis TTL holds live state. PostgreSQL stores device/revocation and minimal session audit, never full live snapshots.
- Rate-limit ticket creation/verification and alert on brute force, replay, device mismatch, and impossible concurrency.

## Offline behavior

- Desktop continues approved local display and deterministic rules from bundled/versioned static data.
- Phone/tablet relay shows disconnected/stale and stops recommendations; it does not silently switch to peer discovery or screen capture.
- Pending manual inputs remain local and expire with the session.
- Static data version/age is visible; unsupported patch disables affected recommendations.

## Update and desktop security

- Signed Windows installer and signed update manifest/artifacts.
- Explicit Tauri capability allowlist; no general shell execution, arbitrary filesystem, or unrestricted network permissions.
- Backend origins pinned/allowlisted; CSP blocks arbitrary content.
- Secrets kept in OS credential store; diagnostics redact Riot ID, local payloads, ticket/token, and paths.
- User can inspect/revoke devices from the web and companion; server kill switch disables relay/rules by version.
- Publish a privacy disclosure covering local collection, relay fields, retention, and deletion.

## Testing and release

- Local adapter fixtures for endpoint unavailable, game start/end, schema drift, reconnect, and patch mismatch.
- Fake-clock tests for 1 Hz polling, expiry, stale recommendations, ticket/session TTL, and cleanup.
- Pairing security tests for entropy, brute force, replay, cross-user, revoked device, and concurrent sessions.
- Offline, sleep/resume, network loss, backend outage, and update rollback tests on supported Windows versions.
- Policy regression tests prove excluded enemy/cooldown/location concepts cannot enter state or rules.
- Tauri permission audit, dependency scan, signed-build verification, and privacy traffic capture.
- Riot review evidence and Windows signing are hard release gates.
