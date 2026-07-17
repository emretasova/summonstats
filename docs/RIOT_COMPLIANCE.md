# Riot Compliance

Status: Planning interpretation, not legal advice

Verified baseline: 2026-07-14. RC-02 and RC-05 were reverified for M3 preparation on 2026-07-15. RC-01, RC-02, RC-03, RC-04, RC-06, RC-07, RC-10, and RC-11 were reverified for M7/M8 preparation on 2026-07-16.

## Operating rule

Riot policy and supported interfaces can change. This document is a release checklist and product constraint, not a permanent permission grant. A feature stays disabled when its status is ambiguous, its source is unsupported, its product registration is stale, or required approval is absent.

## Classification vocabulary

- **Confirmed**: explicitly documented capability or requirement.
- **Allowed**: fits an officially described approved use case, subject to registration and general policy.
- **Allowed with restrictions**: viable only inside the stated data, UX, privacy, and approval boundary.
- **Approval-sensitive**: requires product registration, production approval, RSO approval, or specific Riot review.
- **Risky**: could be interpreted as violating game integrity, privacy, or alternative-ranking policy; keep disabled until reviewed.
- **Unsupported**: may technically exist but lacks Developer Relations support or stability guarantees.
- **Unavailable/unreliable**: the approved sources do not reliably establish the promised fact.
- **Prohibited**: must not be designed, implemented, or marketed.

## Feature matrix

| Feature                                                       | Classification                | Boundary and decision                                                                                                         | Source                                      |
| ------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Official rank/LP and Ranked Solo/Duo history                  | Allowed with restrictions     | Supported public analytics; production release still requires registered/approved access.                                     | RC-01, RC-05                                |
| Region + Riot ID search                                       | Confirmed                     | Require platform because League active-shard discovery is not confirmed. Use PUUID internally.                                | RC-08, RC-09                                |
| Aggregate champion/build/rune/matchup statistics              | Allowed with restrictions     | Show cohort/sample/confidence; do not cover prohibited Arena augment/item win rates.                                          | RC-01                                       |
| Public named specialist profiles                              | Approval-sensitive            | Analyze only reasonably identifiable public ranked players; disclose methodology; offer deletion/suppression.                 | RC-01, RC-02                                |
| Specialist Score                                              | Risky                         | Specialization only; no rank/LP component, MMR/Elo language, or general-skill claim. Obtain Riot review before public launch. | RC-01, RC-04                                |
| Public custom-match history                                   | Prohibited by default         | Excluded from ingestion; custom match data needs player opt-in/RSO conditions.                                                | RC-01                                       |
| Riot account ownership                                        | Approval-sensitive            | Only RSO proves ownership; saved public profiles are not ownership.                                                           | RC-06                                       |
| Subscriptions                                                 | Approval-sensitive            | Only after approved/acknowledged registration, transformative value, and meaningful free tier.                                | RC-03                                       |
| Static pre-game alternatives                                  | Allowed with restrictions     | Multiple choices, not dictated decisions; no session-specific unknown information.                                            | RC-01, RC-04                                |
| Live Client Data companion                                    | Approval-sensitive            | Document feature/endpoints to Riot; documented local HTTPS only; no API key in binary.                                        | RC-02, RC-10                                |
| League Client API integration                                 | Unsupported                   | Avoid for initial companion; no uptime/documentation/change guarantee.                                                        | RC-10                                       |
| Enemy ultimate/summoner cooldown timers                       | Prohibited                    | Automatic or manually assisted tracking is excluded.                                                                          | RC-01                                       |
| Enemy location/jungle memory                                  | Risky/prohibited where hidden | Remove unseen-location and recall-memory controls pending explicit review.                                                    | RC-01, RC-04                                |
| Hidden MMR/server strength                                    | Prohibited or unavailable     | Never calculate or imply alternative skill ranking; regional strength cannot be established from approved data.               | RC-01, RC-04                                |
| Memory reading/injection/packet interception/input automation | Prohibited                    | No exceptions or workaround paths.                                                                                            | RC-04, RC-07                                |
| Historical Riot ID directory/deanonymization                  | Prohibited/risky              | Store current Riot ID only; do not expose hidden or historical identity.                                                      | RC-04, RC-09                                |
| AI-generated facts/scores                                     | Product-prohibited            | AI explains deterministic findings only.                                                                                      | Internal safety decision derived from RC-04 |

## Mandatory product controls

### Registration and release

- Register SummonStats even if a feature does not use a documented API.
- Keep the Developer Portal description, screenshots, live features, data sources, and monetization current.
- Do not publish real-data alpha/beta on a development or personal key.
- Host a working site/prototype, Terms, Privacy Policy, deletion path, and domain-verification token for production review.
- Maintain a compliance sign-off per release and feature-flag any approval-sensitive capability off by default.

### Branding and assets

- Display the required non-endorsement statement in the product footer/legal area.
- Use only permitted Data Dragon/game-specific static assets or assets with independently verified rights.
- Do not use Riot logos/trademarks unless unavoidable and permitted.
- Do not make the product resemble the League client in style or function.
- Treat `graphics/logo.png` as unapproved until its generation/source, trademark similarity, and commercial rights are reviewed.

Required notice:

> SummonStats is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

### Fair play

- Display alternatives only when they increase decision diversity and list conditions, risk, reason, confidence, and limitations.
- Never reveal session information the player could not reasonably know through normal play.
- Never persist enemy state to create timers or unseen-location memory.
- Never interact with gameplay input, processes, memory, packets, Vanguard, or game files.
- Keep Spectator-v5 out of the MVP; do not create a scouting flow.

### Privacy and deletion

- Store the current Riot ID, PUUID, platform membership, and derived public ranked data only as necessary.
- Do not publish PUUID, historical IDs, or inferred real-world identity.
- Process Riot-provided GDPR identifiers and direct user requests through the same deletion workflow.
- Add a suppression tombstone keyed by a one-way lookup token so scheduled discovery does not immediately reingest a deleted identity.
- Rebuild aggregates that retain separable deleted-player contribution; document when an irreversibly anonymous aggregate no longer constitutes personal data.
- On API license termination, stop access and purge Riot Game Information as required.

## Live feature boundary

The initial companion specification is disabled until its own review. If approved, it may:

- Poll documented `https://127.0.0.1:2999/liveclientdata/*` subsets at approximately 1 Hz.
- Use active-player state, game time, and user-authored self/team state.
- Offer safe, tempo, and aggressive alternatives without automating selection or input.
- Relay minimized state through an authenticated ephemeral session.

It may not:

- Read memory, inject, intercept traffic, bypass Vanguard, or use OCR as its primary source.
- Track enemy spell/ultimate cooldowns, hidden locations, inferred jungle camps, or recalled-opponent timers.
- use unsupported LCU endpoints as a release dependency.
- embed the production Riot API key or behave as a direct in-game overlay.

### M7/M8 revalidation record

- Official URLs: https://developer.riotgames.com/docs/lol, https://developer.riotgames.com/policies/general, https://developer.riotgames.com/docs/faqs, and https://developer.riotgames.com/terms
- Verification date: 2026-07-16.
- Classification: Live Client Data and local Game Client endpoints are **documented interfaces**; the exact companion remains **approval-sensitive**; League Client API use remains **unsupported**; hidden-information, automated-input, and decision-removal behavior remains **prohibited**; RSO remains **approval-sensitive**; product/feature registration, monetization conditions, deletion, and license-termination duties are **confirmed requirements**.
- Implemented boundary: the M7 artifact is fixture-only and connection-free, publishes a literal disabled capability, proposes only `gamestats` and `activeplayer` for review, and contains no native distribution path. M8 exposes disabled region/commercial/verification/store-decision metadata only and cannot activate a capability.
- Revalidation trigger: Riot feedback; before any local HTTPS/native/relay/pairing/overlay implementation; before changing fields, inputs, outputs, or cadence; after Vanguard/endpoint/policy changes; before enabling a platform, verification flow, payment/entitlement, or analytics-store migration; and before every affected release.

## Release compliance checklist

- [ ] Product feature inventory matches Developer Portal metadata.
- [ ] Riot policies and endpoint references reverified within seven days of release.
- [ ] Required production/RSO approvals recorded.
- [ ] Non-endorsement notice, Terms, Privacy, export, and deletion paths present.
- [ ] No production fixture fallback.
- [ ] Queue/mode filters exclude custom and Arena data.
- [ ] Specialist language says specialization, not skill/MMR/Elo/server strength.
- [ ] Samples, confidence, source class, and limitations visible.
- [ ] Data Dragon and branding assets pass provenance review.
- [ ] Secrets absent from source, browser, desktop binary, logs, and telemetry.
- [ ] Live/manual inputs pass fair-play review.
- [ ] Suppression/deletion and termination-purge drills pass.

## Source register

Every record was verified on 2026-07-14. “Revalidate” is a mandatory trigger, not a suggestion.

### RC-01 — League game policy and use cases

- Official URL: https://developer.riotgames.com/docs/lol
- Classification: Confirmed policy and documentation.
- Supports: required notice, game integrity, prohibited alternative ranking, production use cases, custom-match privacy, Arena restriction, RSO overview, routing, Data Dragon, and Live Client Data.
- Revalidate: before every release; before public scoring, live features, new queue coverage, or monetization.

### RC-02 — General product registration

- Official URL: https://developer.riotgames.com/policies/general
- Last reverified: 2026-07-15.
- Classification: Confirmed policy; page states last updated 2025-03-11.
- Supports: registration/audit of products and changes, supported ingestion preference, LCU disclosure, branding, monetization, and general integrity.
- Revalidate: before submitting or materially changing any feature and monthly during public operation.

### RC-03 — Monetization policy

- Official URL: https://developer.riotgames.com/policies/general
- Classification: Confirmed policy.
- Supports: approved/acknowledged status, free tier, transformative paid value, and permitted payment models.
- Revalidate: before designing pricing, enabling advertisements, accepting payment, or changing entitlements.

### RC-04 — League game integrity

- Official URL: https://developer.riotgames.com/docs/lol
- Classification: Confirmed policy.
- Supports: no hidden competitive information, decision diversity, no dictated decisions, no MMR/Elo alternatives, and no deliberately hidden-player analysis.
- Revalidate: before every analysis/scoring/live feature and every release.

### RC-05 — API key levels and rate limits

- Official URL: https://developer.riotgames.com/docs/portal
- Last reverified: 2026-07-15.
- Classification: Confirmed portal guidance.
- Supports: 24-hour development keys, private personal keys, public production-key requirement, starting production budgets, rate-limit types, and `Retry-After` behavior.
- Revalidate: before implementing the Riot client, submitting production access, changing traffic scale, or releasing.

### RC-06 — Riot Sign On approval

- Official URLs: https://developer.riotgames.com/docs/faqs and https://developer.riotgames.com/docs/lol
- Classification: Confirmed approval dependency.
- Supports: approved production application prerequisite and OAuth/OpenID integration direction.
- Revalidate: when production approval is granted and immediately before implementing RSO using the private instructions supplied by Riot.

### RC-07 — Vanguard and local tools

- Official URL: https://developer.riotgames.com/docs/faqs
- Classification: Confirmed FAQ guidance.
- Supports: memory-reading tools do not work/are not allowlisted; LCU/in-game APIs may work but are not supported by Developer Relations.
- Revalidate: before companion development, signing, or release and after Vanguard announcements.

### RC-08 — Riot ID and PUUID

- Official URL: https://developer.riotgames.com/docs/lol
- Classification: Confirmed identity guidance.
- Supports: Riot ID-facing search, ACCOUNT-V1 resolution, PUUID preference, and summoner-name deprecation.
- Revalidate: before identity/search implementation or an ACCOUNT/SUMMONER API version change.

### RC-09 — Region remains required for League lookup

- Official URL: https://developer.riotgames.com/docs/summoner-name-to-riot-id-faq
- Classification: Confirmed guidance as of the source page; capability may change.
- Supports: platform plus Riot ID form and absence of confirmed League active-shard lookup.
- Revalidate: before search implementation and quarterly; remove region input only after official League support is verified.

### RC-10 — Data Dragon, League Client, and Live Client Data

- Official URL: https://developer.riotgames.com/docs/lol
- Classification: Data Dragon and Game Client endpoints documented; League Client API explicitly unsupported.
- Supports: static assets/data, version lag warning, local HTTPS endpoints, available live subsets, and LCU stability warning.
- Revalidate: on every game patch for Data Dragon; before companion implementation and each companion release.

### RC-11 — API terms, GDPR, and termination

- Official URL: https://developer.riotgames.com/terms
- Classification: Confirmed legal terms; source page is old and must be read with current policies.
- Supports: GDPR identifier forwarding and purge on termination.
- Revalidate: before privacy implementation, public launch, deletion-policy changes, and after Riot legal notices.
