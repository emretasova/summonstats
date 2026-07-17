# Frontend Closure Matrix

Status: Current implementation truth
Verified: 2026-07-17

## Meaning of status

- **Implemented** means the repository contains the route/component/state and
  automated evidence described by the approved frontend plan.
- **Implemented behind gate** means the frontend and contract boundary exist,
  but real use remains fail-closed until an external approval, credential, or
  managed-service proof is complete.
- **Contract gated** means the UI intentionally shows an unavailable state or
  no route; inventing frontend data would violate the approved plan.
- **Owner review** means code cannot truthfully complete the item.

## Foundation

| ID  | Status      | Repository evidence                                                                                                                                      | Remaining gate                                                          |
| --- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| F00 | Implemented | Typed active/preview registry, profile tests, development-only Design Lab, production 404                                                                | None                                                                    |
| F01 | Implemented | Native button/icon/link/search/select/choice/switch/tab/badge/tooltip/popover/dialog/drawer/menu/pagination/progress/skeleton/table/form-error contracts | Manual assistive-technology review                                      |
| F02 | Implemented | Shared metric, source, freshness, asset, match, build, rune, evidence, versus, video-preview and Specialist Score recipes; exhaustive state union        | Page presenters may adopt more recipes only when it reduces duplication |
| F03 | Implemented | EN/TR app shell, skip link, desktop/mobile navigation, locale switch, search entry, footer and explicit demo/local/public disclosure                     | Manual screen-reader review                                             |
| F04 | Implemented | Poster-first atmosphere, reduced-motion/mobile media policy, missing-art fallback and public rights rejection                                            | Logo/video rights review; optional reviewed transcoding                 |

## Public and local analytics

| ID  | Status               | Implemented scope                                                                                                              | Deliberately unavailable or external                              |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| P01 | Implemented          | EN/TR signed-out demo homepage and loopback local entry; local configuration redirects localized home to real-data search      | Public real-data activation and review-only media rights          |
| P02 | Implemented          | Unicode Riot ID validation, required platform, real local worker status polling, safe failure codes and no provider fallback   | Distinct expired-key copy awaits a sanitized live expiry response |
| P03 | Implemented          | Opaque player identity, official rank, freshness, metrics, save action, first match page and limitations                       | Mastery/trend/player aggregate sections remain contract gated     |
| P04 | Implemented          | 10/20/50 count, cursor navigation, freshness, empty state, focused-player links and responsive rows                            | Unsupported filters remain absent                                 |
| P05 | Implemented          | Focused participant, teams, purchases, perks, evidence-linked findings, limitations and related links                          | Full objective/economy event timeline remains contract gated      |
| P06 | Implemented          | Pinned locale-aware Data Dragon directory, search, roles and stable art fallback                                               | Runtime `latest` and unreviewed mirrors remain forbidden          |
| P07 | Implemented          | Role/cohort context, metrics, matchup links, sample/confidence/method and insufficient-sample state                            | Build/rune archetype contract                                     |
| P08 | Implemented          | Allowlisted champion/opponent/role finder and canonical route construction                                                     | Recommendation generation remains absent                          |
| P09 | Implemented          | Versus view, metrics, build/rune observations, save action, limitations and separate editorial landmark                        | Editorial/video provenance contract                               |
| P10 | Implemented          | Contracted champion/role/platform filters, samples, confidence, method and empty state                                         | Category/confidence/sort controls remain absent until contracted  |
| P11 | Implemented          | Score, confidence, sample, official-rank separation, champion metrics and recent-match empty state                             | Player-specific score-component breakdown contract                |
| P12 | Implemented          | Anchorable source, freshness, score, finding, AI and version boundaries                                                        | Activation claims remain absent                                   |
| P13 | Implemented as draft | EN/TR legal hub/documents, Riot notice and review disclosure                                                                   | Owner/legal approval, real contact and final policy text          |
| P14 | Implemented          | Localized loading, not-found, route error, global error, maintenance, suppression and policy-disabled surfaces with safe codes | Manual screen-reader review                                       |

All `/local/{locale}` analytics routes use only the loopback server provider.
They share presentation view models with demo routes but never switch to demo
fixtures after an API, database, Redis, worker, Riot, or contract failure.

## Account

| ID      | Frontend status                                                                   | Activation or contract gate                                                                                                                      |
| ------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| A01     | Sign-in disabled/misconfigured/ready/sent/error UI implemented                    | Transactional email, managed database and deployed session evidence                                                                              |
| A02     | Route-scoped account overview; 401/429/503/ready states come from same-origin BFF | Managed authenticated session                                                                                                                    |
| A03-A04 | Public player/matchup save actions plus private list/remove views implemented     | Managed session; unknown saved champion IDs safely return to finder                                                                              |
| A05-A07 | Private progress, goals and bounded explanation views implemented                 | Approved Riot ownership, benchmark data and AI gates                                                                                             |
| A08-A09 | Preferences, logout, device list and revoke views implemented                     | Managed session/device evidence                                                                                                                  |
| A10     | Export/deletion request and irreversible confirmation implemented                 | The current API has accepted-request and export-download contracts but no privacy-status read contract; progress/expired UI stays contract gated |

Account-ready browser evidence uses an intercepted typed network response. No
private fixture provider exists in application code, and a disabled BFF still
renders the explicit fail-closed account state.

## Operations, companion and expansion

| IDs     | Status                         | Reason                                                                                                                |
| ------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| O01-O08 | Contract gated                 | Admin self/authz, health, queue, job, DLQ list/detail, config, verification, audit and methodology reads do not exist |
| C01     | Implemented                    | Network-disabled companion review surface uses the approved profile and safe capability copy                          |
| C02     | Approval gated                 | Requires written Riot review, native transport, pairing, relay, privacy and signing design                            |
| E01     | Contract implemented; UI gated | No authorized admin shell exists and expansion cannot activate itself                                                 |

## Automated evidence

- UI and web unit tests cover registry rules, primitive semantics, exhaustive
  state mapping, Data Dragon policy, provider boundaries, account scopes and
  save-role mapping.
- Browser coverage includes EN/TR demo flows, local no-fallback routes,
  account disabled and mocked-ready states, system states, keyboard flow, axe
  checks, responsive widths, visual baselines, missing art, and media budgets.
  The final production-server matrix passes all 54 checks, including 12
  reviewed visual baselines and widths from 360 through 1440 pixels.
- Production build and typecheck are run sequentially because `.next/types` is
  shared.

## Human and external completion list

1. Complete EN/TR screen-reader and 200% browser-zoom review on the critical
   flows and record device/AT versions.
2. Approve or replace the review-only logo and atmosphere source before public
   production use.
3. Finalize Terms, Privacy, deletion contact/process and accessibility text
   with owner/legal review.
4. Activate public data only after Riot product registration/approval and a
   production key; never deploy the developer-key local mode.
5. Add admin, privacy-status, missing analytics, editorial, or live companion
   surfaces only after their schema-first contracts and approvals exist.
