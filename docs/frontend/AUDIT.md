# Frontend Audit

Status: FE-0 baseline preserved; closure audit appended
Verified: 2026-07-17

## Purpose

This audit freezes the starting point for the replaceable frontend program. It
must be read with the [master plan](FRONTEND_MASTER_PLAN.md),
[execution system](FRONTEND_EXECUTION_SYSTEM.md), and
[approved visual direction](FRONTEND_VISION.md).

## Route and data inventory

| Surface                             | Data boundary        | Current implementation             | Test evidence       | Target  |
| ----------------------------------- | -------------------- | ---------------------------------- | ------------------- | ------- |
| `/`                                 | Redirect only        | Redirects to `/en`                 | Covered indirectly  | P01     |
| `/{en,tr}`                          | Explicit demo        | Page imports isolated fixtures     | Smoke, a11y, visual | P01/P02 |
| `/{locale}/player/{id}`             | Explicit demo        | Summary and matches from fixtures  | Smoke, a11y, visual | P03/P04 |
| `/{locale}/match/{id}`              | Explicit demo        | Fixed match and findings           | Smoke, a11y         | P05     |
| `/{locale}/champions/{champion}`    | Explicit demo        | Fixture champion-role statistics   | Smoke               | P07     |
| `/{locale}/matchups/{slug}`         | Explicit demo        | Fixture matchup aggregate          | Smoke               | P09     |
| `/{locale}/specialists`             | Explicit demo        | Fixture leaderboard                | Smoke, a11y         | P10     |
| `/{locale}/specialists/{id}`        | Explicit demo        | Fixture specialist profile         | Smoke               | P11     |
| `/{locale}/legal`                   | Static trust content | Combined legal/methodology page    | Smoke, a11y         | P12/P13 |
| `/{locale}/account`                 | Private, fail closed | Same-origin BFF client workspace   | Unit, smoke, a11y   | A02-A10 |
| `/local/{locale}`                   | Local real data      | Server action and local API client | Unit only           | P01/P02 |
| `/local/{locale}/status/{statusId}` | Local real data      | Refresh-state polling page         | Unit only           | P02     |
| `/local/{locale}/player/{playerId}` | Local real data      | Validated public contracts         | Unit only           | P03/P04 |
| `/local/{locale}/match/{matchId}`   | Local real data      | Validated match detail             | Unit only           | P05     |
| `/api/account/*`                    | Private BFF          | Exact route/method allowlist       | Contract/unit       | A01-A10 |
| `apps/companion`                    | Review fixture       | Network-disabled Vite surface      | Unit                | C01     |

The canonical target mapping is maintained in [PAGE_MAP.md](PAGE_MAP.md).

## Component inventory

- `packages/ui/src/index.tsx` contains four legacy presentation components:
  `DemoBanner`, `ConfidenceBadge`, `MetricCard`, and `SectionHeading`.
- App-shared components are `SiteShell`, `SearchPanel`, `SpecialistList`,
  `ChampionMark`, and `ScoreRing`.
- `AccountDashboard.tsx` combines fetching, mutations, copy, state, and all
  account presentation in one client component.
- Routes have no shared page-view-model or semantic-section boundary.
- Public demo routes import fixtures directly. Local routes validate contracts
  server-side and map them directly to JSX. These providers must never fall
  back to one another.

## Styling inventory

- `apps/web/app/globals.css` is the compatibility stylesheet for the current
  route markup. It contains reset, legacy tokens, component rules, page rules,
  account rules, and repeated responsive breakpoints.
- The audited file contains 59 distinct direct hex colors and 107 distinct
  pixel values. Migration must be incremental; a one-shot rewrite is rejected.
- Tailwind is imported but is not the design-system authority. It remains until
  FE-8 decides whether removal is safe.
- The new foundation uses cascade layers and semantic custom properties. Legacy
  selectors remain operational during FE-1.

## Localization inventory

- `apps/web/lib/i18n.ts` has a typed EN/TR locale boundary and reusable copy for
  nav, homepage, labels, legal, and account.
- Several route components still contain direct English copy.
- FE-1 does not migrate route copy. The typed split and page migration begin in
  FE-2, with EN/TR parity enforced before removing the old dictionary.

## Static assets and media

- Riot Data Dragon remains the only canonical game-asset authority.
- `graphics/logo.png` is a 2172×724 user-provided source asset.
- `graphics/background-landing.mp4` is a 37-second, 33.8 MB source and is too
  large to serve directly.
- Both assets are `review_only`: permitted in local/demo review, blocked for a
  public production activation until rights and Riot-similarity review passes.
- FE-1 provides a typed manifest and deterministic media-preparation tooling.
  The source video is never copied to `apps/web/public` unchanged.

## Contract gaps

The frontend must show `capability_gated` or `unavailable`, not calculate or
invent data, for:

- public mastery lists and player champion/role aggregates;
- champion build/rune archetypes beyond current contracts;
- specialist score-component breakdown and extra board filters;
- complete objective/economy timelines;
- editorial video/stream catalogues;
- admin identity, authorization, health, queue, DLQ, configuration, and audit
  reads.

## Baseline validation

The pre-FE-1 baseline was observed on 2026-07-16:

- web lint passed;
- 7 web unit-test files / 16 tests passed;
- web build passed;
- sequential web typecheck passed;
- three visual baselines existed: EN desktop homepage, TR mobile homepage, and
  EN tablet player;
- format check failed only on the newly supplied frontend planning documents.

Build and typecheck must remain sequential because they share `.next/types`.

## Protected boundaries

- No production fixture fallback.
- No public PUUID or restricted identifier.
- No client-side Riot secret or direct Riot request.
- No frontend score, finding, benchmark, or intent calculation.
- No review-only asset in public production.
- No account BFF origin/cookie/no-store relaxation.

## Closure audit — 2026-07-17

The baseline above is intentionally retained as migration evidence. It no
longer describes the active component tree. Current inspection confirms:

- semantic public, local and account route trees are implemented;
- `/local/{locale}` now mirrors player/profile/history/match/champion/matchup/
  specialist presenters without provider fallback;
- `packages/ui` contains typed profile/tokens, native primitives, data/gaming
  recipes, media boundaries, layout recipes and exhaustive state mapping;
- `packages/static-data` owns pinned Data Dragon URL/version/locale/rights and
  fallback policy;
- legacy `SiteShell`, `SearchPanel`, `SpecialistList`, `ChampionMark`,
  `ScoreRing`, `AccountDashboard`, Tailwind import and compatibility stylesheet
  have been removed;
- P14 now includes localized not-found/loading/error/global-error,
  maintenance, suppression and policy-disabled surfaces;
- account disabled/ready presentation is driven by actual same-origin BFF
  responses; ready browser evidence uses a mocked network contract, not an
  application fixture provider;
- public player/matchup save actions use existing BFF contracts and never imply
  Riot-account ownership;
- feature TS/TSX contains no direct hex/pixel visual constants.

See the [closure matrix](CLOSURE_MATRIX.md) for every F/P/A/O/C/E identifier,
its repository evidence, and the external or contract gates that remain.
