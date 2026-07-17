# Frontend Design System

Status: Design direction and token baseline

Last updated: 2026-07-16

## Design intent

SummonStats should feel like an esports analysis desk shaped by champion identity: dark, precise, competitive, premium, data-rich, and fast. It must not resemble a generic SaaS dashboard, AI chat wrapper, League client clone, or existing tracker.

The existing `graphics/logo.png` suggests a gold/cyan, upward-performance motif. It is a candidate mood reference only until provenance, trademark similarity, small-size legibility, and commercial rights are reviewed. Production must include simplified original wordmark/icon variants rather than scaling the full raster image into every context.

## Foundations

### Color

| Token            | Value     | Use                       |
| ---------------- | --------- | ------------------------- |
| `ink-950`        | `#070B0F` | Page background           |
| `ink-900`        | `#0B1117` | Primary surface           |
| `ink-850`        | `#101820` | Raised surface            |
| `ink-800`        | `#17212B` | Hover/selected surface    |
| `line-subtle`    | `#26323D` | Dividers and borders      |
| `text-primary`   | `#F2F5F7` | Primary text              |
| `text-secondary` | `#A8B2BC` | Supporting text           |
| `text-muted`     | `#74818D` | Metadata only             |
| `gold-500`       | `#C9A55A` | Brand/premium accent      |
| `cyan-500`       | `#2DC8D4` | Interactive/data accent   |
| `blue-500`       | `#5C8DFF` | Information               |
| `green-500`      | `#3CCB8E` | Positive/high confidence  |
| `amber-500`      | `#E6AA45` | Medium confidence/caution |
| `red-500`        | `#E05B64` | Risk/negative/error       |

Do not communicate status with color alone. Text and icons must pass WCAG 2.2 AA contrast against their actual surfaces. Gradients are limited to controlled champion hero overlays and small rank accents.

### Typography

- Display: `Barlow Condensed`, 600–700, for hero/page titles and compact numeric emphasis.
- UI/body: `Inter`, 400–700, for labels, prose, tables, and controls.
- Tabular numbers enabled for ranks, scores, rates, samples, gold, and timelines.
- Base body is 16 px/1.5; dense table metadata may reach 12 px only with adequate contrast and zoom behavior.
- Headings use restrained size changes; mobile pages must not be dominated by oversized hero text.

### Spacing, radius, border, elevation

- 4 px spacing grid: `1, 2, 3, 4, 6, 8, 12, 16` map to 4–64 px.
- Radius: 4 px controls/badges, 8 px cards/panels, 12 px modal/hero maximum. Pills only for true tags/status.
- One-pixel borders carry most hierarchy; elevation is low-contrast and sparse.
- Dense tables use 40–48 px rows; touch layouts provide at least 44 px interactive targets.

### Motion

- 100 ms feedback, 160 ms standard transition, 240 ms complex panel transition.
- Use opacity/transform and avoid constant ambient animation.
- Rank/champion particles are optional, subtle, nonessential, and disabled for reduced motion or low-power mode.
- Loading states reserve layout to prevent shifts.

## Semantic tokens

- Confidence: low red-muted, medium amber, high green, each paired with label and explanation.
- Risk: safe green/cyan, tempo amber/blue, aggressive red/gold; never imply guaranteed outcomes.
- Performance: positive/neutral/negative uses both sign/icon/label.
- Team side: blue/red semantic variants that remain distinct from success/error.
- Roles: top ochre, jungle green, middle violet-blue, bottom cyan, support rose; always include role icon/text.
- Rank: Iron grey, Bronze bronze, Silver silver, Gold warm gold, Platinum teal, Emerald green, Diamond blue, Master purple, Grandmaster red, Challenger cyan-gold. Rank colors decorate frames/badges, not body text.
- Champion atmosphere: extract a small curated palette per champion/skin from approved assets and constrain it to hero accents; it cannot override semantic colors.

## Layout system

- Desktop content maximum 1440 px with 12-column grid; analysis pages favor a 8+4 main/inspector split.
- Tablet uses 8 columns; mobile 4 columns and progressive disclosure.
- Desktop has persistent global search and contextual subnavigation. Mobile has compact header and bottom navigation only for primary destinations.
- Tables collapse into comparison rows/cards only when column meaning remains clear; do not horizontally hide critical sample/confidence data.
- Sticky elements must not cover findings or obstruct browser zoom.

## Core components

- Global region + Riot ID search with robust Unicode/error/loading states.
- Player identity header with current Riot ID, region, official rank, freshness, and follow/save distinction.
- Metric cell/card with value, source class, sample, confidence, method tooltip, and stale state.
- Match row and timeline event strip.
- Champion-role switcher and matchup finder.
- Build path with purchase sequence/time/scenario and incomplete-path state.
- Rune comparison with sample/adjusted result and no “guaranteed best” copy.
- Specialist score breakdown, confidence, category, and official rank context.
- Finding panel with evidence first, deterministic/AI label, action, and limitation.
- Data-state banner for demo, stale, insufficient sample, upstream incident, or policy-disabled.
- Admin tables/forms using the same tokens but optimized for safety, audit, and confirmation.

## Page direction

- Homepage: focused search, Wave 1 region affordance, current-patch specialist/champion highlights, and methodology trust signals.
- Public profile: identity/rank header, champion/role distribution, match history, trends, and transparent refresh state.
- Match detail: result/participants, evidence timeline, deterministic findings, builds/runes, and benchmark context.
- Champion page: atmospheric hero crop, role tabs, matchup matrix, archetypes, specialist list, patch/sample controls.
- Specialist leaderboard: dense filter/sort table, score explanation, confidence, platform visibility, and no “world's best” language.
- Specialist profile: champion atmosphere, category/score components, activity, archetypes, matchups, verified opt-in links.
- Matchup page: statistical evidence first; editorial plans in a separately labeled section.
- Personal progress: private score/trend evidence with no public default.
- Application account: compact identity, preferences, saved public analytics, active-device revocation, current-session logout, and privacy controls; signed-out, disabled, misconfigured, loading, accepted-deletion, rate-limited, and failure states must be explicit, bilingual, and free of fictional private data.
- Live second screen: large legible self state, three alternatives maximum, staleness, connection, and manual self/team controls.
- Companion review surface: persistent `review fixture`/`inceleme örneği` label, explicit disconnected and Riot-approval-pending copy, own-state fields only, zero-to-three visibly conditional alternatives, and no visual imitation of an in-game overlay. Capability flags and unsupported states must remain visible in both languages; the surface must never imply that browser interaction controls League.
- Admin: information-dense audit/configuration workspace, no decorative hero treatments.

## Data and AI labeling

- `Riot fact`: directly sourced/normalized official payload field.
- `SummonStats calculation`: deterministic metric/finding with method version.
- `Approximate`: evidence-backed inference with limitation.
- `Editorial`: human-authored strategy and verification.
- `AI explanation`: generated wording tied to finding IDs, never the evidence source.

Every metric detail surface shows generated time, cohort, sample, confidence, patch range, source distribution, and methodology/limitation link.

## Accessibility and localization

- WCAG 2.2 AA, keyboard operation, semantic HTML, landmarks, skip links, visible focus, error summaries, and live regions for refresh status.
- Charts include tabular/text equivalents; icons have accessible names where meaningful.
- Respect 200% zoom, reduced motion, contrast preferences, and dynamic text.
- English and Turkish copy must be professionally reviewed; no concatenated sentence fragments or layout assumptions based on English length.
- Use ICU message formatting for plural/number/date. Persist UTC and format in user timezone.
- Search accepts Unicode and clearly explains `#` separation without rejecting valid Riot ID letters.

## Visual QA

Test at 360, 390, 768, 1024, 1280, and 1440 px plus content stress cases: long Riot IDs, Turkish text, missing art, low sample, 50-match lists, dense leaderboard, high zoom, reduced motion, and color-vision simulation. Production assets require licensing/provenance review and documented Data Dragon version.

Riot permits specified static game assets but prohibits close resemblance/endorsement. Source: [Riot general policy](https://developer.riotgames.com/policies/general) and [League/Data Dragon documentation](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed branding/static-source boundary**, revalidate before brand approval, asset ingestion, and every public redesign.
