# Frontend Page Map

Status: Current route/specification source of truth
Last updated: 2026-07-17

## Route policy

- Public and account routes carry `/{locale}` with `en` and `tr` parity.
- Admin routes use `/admin` without a locale segment and localize from the
  authorized user's preference.
- Demo, local, future public, and account providers are selected explicitly.
- A provider failure never switches to fixtures or another provider.
- Legacy routes remain until their canonical redirect or hub behavior ships.

## Foundation surfaces

| ID  | Surface             | Route/preview                                 | Specification                                 |
| --- | ------------------- | --------------------------------------------- | --------------------------------------------- |
| F00 | Design registry     | `/__design` in development; 404 in production | [App shell/foundation](pages/00-app-shell.md) |
| F01 | Core primitives     | Design Lab                                    | [App shell/foundation](pages/00-app-shell.md) |
| F02 | Data/gaming recipes | Design Lab                                    | [App shell/foundation](pages/00-app-shell.md) |
| F03 | Global shell        | Shared localized layouts                      | [App shell/foundation](pages/00-app-shell.md) |
| F04 | Motion/media        | Shared media primitives                       | [App shell/foundation](pages/00-app-shell.md) |

## Public discovery and analytics

| ID  | Canonical route                                   | Legacy/current route                    | Specification                                          |
| --- | ------------------------------------------------- | --------------------------------------- | ------------------------------------------------------ |
| P01 | `/{locale}`                                       | Existing                                | [Public home](pages/01-public-home.md)                 |
| P02 | Shared search and `/local/{locale}/status/{id}`   | Existing local status                   | [Search/refresh](pages/02-search-and-refresh.md)       |
| P03 | `/{locale}/player/{playerId}`                     | Existing                                | [Player/profile](pages/03-public-player-profile.md)    |
| P04 | `/{locale}/player/{playerId}/matches`             | Implemented                             | [Player/profile](pages/03-public-player-profile.md)    |
| P05 | `/{locale}/match/{matchId}`                       | Existing                                | [Match detail](pages/04-match-detail.md)               |
| P06 | `/{locale}/champions`                             | Implemented                             | [Champion/role](pages/05-champion-role.md)             |
| P07 | `/{locale}/champions/{champion}/{role}`           | Legacy route is a hub                   | [Champion/role](pages/05-champion-role.md)             |
| P08 | `/{locale}/matchups`                              | Implemented                             | [Matchup Lab](pages/06-matchup-lab.md)                 |
| P09 | `/{locale}/matchups/{champion}/{role}/{opponent}` | Known legacy slug redirects             | [Matchup Lab](pages/06-matchup-lab.md)                 |
| P10 | `/{locale}/specialists`                           | Existing                                | [Specialist board](pages/07-specialist-leaderboard.md) |
| P11 | `/{locale}/specialists/{playerId}`                | Existing                                | [Specialist profile](pages/08-specialist-profile.md)   |
| P12 | `/{locale}/methodology`                           | Implemented                             | [Public](pages/PUBLIC.md#p12--methodology)             |
| P13 | `/{locale}/legal/{document}`                      | Implemented; owner/legal review pending | [Public](pages/PUBLIC.md#p13--legal-and-trust)         |
| P14 | Framework system routes                           | Implemented                             | [Public](pages/PUBLIC.md#p14--system-surfaces)         |

### Local real-data mirrors

The loopback-only surface now mirrors P03-P11, including P04 history, at
`/local/{locale}/{player|match|champions|matchups|specialists}/...`. These
routes reuse typed semantic presenters but call only the local server-side
provider. API/configuration failure remains visibly local and never switches to
demo fixtures. Public activation is still a separate production-key and product
approval gate.

## Account

| ID  | Canonical route                    | Specification                                                  |
| --- | ---------------------------------- | -------------------------------------------------------------- |
| A01 | `/{locale}/sign-in`                | [Account workspace](pages/09-account-and-personal-progress.md) |
| A02 | `/{locale}/account`                | [Account workspace](pages/09-account-and-personal-progress.md) |
| A03 | `/{locale}/account/saved/players`  | [Account workspace](pages/09-account-and-personal-progress.md) |
| A04 | `/{locale}/account/saved/matchups` | [Account workspace](pages/09-account-and-personal-progress.md) |
| A05 | `/{locale}/account/progress`       | [Account workspace](pages/09-account-and-personal-progress.md) |
| A06 | `/{locale}/account/goals`          | [Account workspace](pages/09-account-and-personal-progress.md) |
| A07 | `/{locale}/account/explanations`   | [Account workspace](pages/09-account-and-personal-progress.md) |
| A08 | `/{locale}/account/preferences`    | [Account workspace](pages/09-account-and-personal-progress.md) |
| A09 | `/{locale}/account/devices`        | [Account workspace](pages/09-account-and-personal-progress.md) |
| A10 | `/{locale}/account/privacy`        | [Account workspace](pages/09-account-and-personal-progress.md) |

## Operations and future surfaces

O01-O08, C01-C02, and E01 are mapped in
[Operations and future](pages/OPERATIONS_AND_FUTURE.md). Admin and live companion
work remain contract/approval gated.

Detailed readiness records are [Admin](pages/10-admin.md) and
[Companion review](pages/11-companion-review.md). Current implementation truth
is summarized in the [closure matrix](CLOSURE_MATRIX.md).
