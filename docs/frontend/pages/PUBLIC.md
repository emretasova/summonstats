# Public Page Specifications

Status: FE-3/FE-4 implemented; public activation remains gated
Last updated: 2026-07-17

All pages use explicit providers, typed view models, EN/TR copy, the shared
state matrix, safe error codes, and no fixture fallback.

## P01 — Signed-out homepage

- Route: `/{locale}`.
- Outcome: search for a player and understand the three product pillars.
- Data: explicit demo today; local search submits to its real worker boundary.
- Sections: atmosphere hero, one primary search, player analytics, matchup
  learning, specialist discovery, methodology trust, compact final search.
- Gate: review-only brand media never activates in public production.
- Acceptance: mobile/reduced-motion static composition; no invented metrics or
  signed-in recommendations; demo/local disclosure is visible.

## P02 — Search and refresh

- Surface: homepage/global search and `/local/{locale}/status/{statusId}`.
- Contracts: player resolution request, accepted status, refresh status.
- States: invalid Unicode Riot ID, queued/running/succeeded/failed/expired,
  stale, not found, rate limit, upstream failure, and suppression.
- Acceptance: region is required; local mode uses the worker; demo resolves
  only documented fixtures; neither provider falls back.

## P03 — Player profile

- Route: `/{locale}/player/{playerId}`.
- Contracts: player summary and first match page.
- Sections: identity, official rank, freshness, supported metrics, matches,
  limitations, and explicit gates for unsupported aggregates/mastery/trends.
- Acceptance: no PUUID/raw DTO; unranked, stale, refreshing, and empty are
  distinct; official rank is never presented as a SummonStats score.

## P04 — Match history

- Route: `/{locale}/player/{playerId}/matches`.
- Contract: cursor-based player match list with supported 10/20/50 counts.
- Sections: result/champion/role/KDA/items/duration/patch rows and pagination.
- Acceptance: no unsupported filters; cursor and empty/partial/stale states work
  as accessible comparison rows on mobile.

## P05 — Match detail

- Route: `/{locale}/match/{matchId}`.
- Contract: participants, purchase path, perks, findings, and evidence.
- Sections: result metadata, teams, focused player, build, runes, findings,
  evidence, limitations, related links.
- Gate: full objective/economy timeline is unavailable until contracted.
- Acceptance: findings link to evidence and never claim hidden intent/state.
- Related profile and champion-role links use only opaque/allowlisted context.

## P06 — Champion directory

- Route: `/{locale}/champions`.
- Data: pinned official Data Dragon manifest and localized search.
- Sections: directory, search, role navigation, static-data freshness.
- Acceptance: no runtime `latest`; missing/blocked art has a stable fallback.

## P07 — Champion-role intelligence

- Route: `/{locale}/champions/{champion}/{role}`.
- Contract: champion-role statistics and linked matchup aggregates.
- Sections: hero, role/scope context, supported metrics, matchup links,
  methodology metadata.
- Gate: build/rune archetypes remain unavailable until contracted.
- Acceptance: every derived metric exposes sample/confidence/method context.

## P08 — Matchup finder

- Route: `/{locale}/matchups`.
- Data: static champion manifest plus supported role selection.
- Outcome: build a valid canonical P09 route.
- Acceptance: user input cannot create arbitrary remote asset URLs or unsupported
  recommendations.

## P09 — Matchup detail

- Route: `/{locale}/matchups/{champion}/{role}/{opponent}`.
- Contract: matchup aggregate, build paths, rune pages, limitations.
- Sections: versus hero, cohort/statistics, builds/runes, editorial slot,
  methodology.
- Gate: editorial/video is empty until provenance is contracted.
- Acceptance: statistical and editorial landmarks are separate; no causal or
  “best” wording.

## P10 — Specialist board

- Route: `/{locale}/specialists`.
- Contract: champion, role, platform, cursor, and count filters.
- Acceptance: no nonfunctional category/confidence/sort controls; platform,
  confidence, method, and sample are visible; no general-skill claim.

## P11 — Specialist profile

- Route: `/{locale}/specialists/{playerId}`.
- Contract: specialist profile, score, confidence, sample, official rank,
  champion statistics, and recent matches.
- Gate: player score-component breakdown remains unavailable.
- Acceptance: methodology weights may be general explanatory copy only;
  official rank is visually and semantically separate from specialization.

## P12 — Methodology

- Route: `/{locale}/methodology`.
- Sections: source classes, freshness, score methods, findings, AI boundary,
  versions, limitations, and data sources.
- Acceptance: anchorable details and no unapproved activation claim.

## P13 — Legal and trust

- Routes: `/{locale}/legal/{terms|privacy|data-deletion|accessibility}` plus hub.
- Acceptance: EN/TR, non-endorsement notice, draft/legal-review status, and
  accessible navigation between documents.

## P14 — System surfaces

- Routes: localized not-found, error/global-error, loading, maintenance,
  suppression, and policy-disabled surfaces.
- Acceptance: no raw stack/error; safe code, retry/back action, preserved locale,
  keyboard focus, and live announcement where state changes.
