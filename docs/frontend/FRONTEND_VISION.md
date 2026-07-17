# SummonStats Frontend Vision — Immersive Esports Direction

Status: Approved visual reference and asset strategy
Last updated: 2026-07-17

The active implementation profile is recorded in
[designs/immersive-esports-v1.md](designs/immersive-esports-v1.md).

## 1. Reference intent

Primary mood reference:

- Behance: `Product Esport | UX/UI Gaming Platform & Promo Page`
- Reference purpose: atmosphere, composition, typography rhythm, champion art integration, and promotional storytelling.
- The reference must not be copied component-for-component, screen-for-screen, or with matching branding/layout.
- SummonStats remains an analytics and learning product, not a coaching marketplace or League client clone.

## 2. What to adopt from the reference

### A. Deep immersive background

- Near-black base with a controlled violet undertone.
- Large uninterrupted background areas rather than stacking every section inside cards.
- Soft radial glows behind hero art and important interactive areas.
- No full-page noisy texture or continuous animated particles.

### B. Strong editorial typography

- Large, compact display headlines.
- Short lines with deliberate breaks.
- One high-energy accent color reserved for actions, active state, and key words.
- Supporting copy remains quiet and high-contrast enough for long reading.

### C. Champion art as composition

- Champion splash/cutout art may overlap section boundaries.
- Art supports hierarchy rather than becoming a decorative thumbnail grid.
- Subject placement preserves text and data readability.
- Champion atmosphere is scoped to hero/section accents and never changes semantic status colors.

### D. Alternating page rhythm

Use a repeated rhythm:

```text
immersive hero
-> product proof / real data preview
-> focused feature story
-> dense interactive analytics area
-> trust / methodology
-> final search action
```

Sections should feel like scenes in one experience rather than a stack of unrelated SaaS cards.

### E. Thin framed product previews

- Use fine borders and low-contrast inner surfaces for application previews.
- Allow screenshots/data modules to float over the background.
- Keep radii restrained.
- Avoid heavy shadows, large glass blur, and oversized pill controls.

### F. Asymmetric decorative balance

- Controlled champion cutouts, small symbols, lines, and glow anchors may break the grid.
- Decorative elements remain `aria-hidden`, non-interactive, and disabled/reduced in low-power or reduced-motion states.
- Decoration cannot overlap important data or create false affordances.

## 3. What not to adopt

- Permanent purple tint across every internal analytics page.
- Tiny low-contrast body copy.
- Neon green for success, CTA, confidence, and selected states at the same time.
- Excessive vertical whitespace on data-heavy pages.
- Coaching marketplace, booking, payment, or mentor UI.
- League client-like chrome or Riot logo use.
- Large promotional character art inside admin/account/privacy surfaces.
- Decorative cards that do not improve information hierarchy.
- “Best”, guaranteed improvement, hidden MMR, or causal claims.

## 4. SummonStats visual translation

### Core palette

The existing ink palette remains the product foundation.

Proposed immersive additions:

```text
atmosphere-violet-950: #10051E
atmosphere-violet-900: #19072B
atmosphere-violet-800: #291044
accent-mint-500:      #37F2AE
accent-mint-600:      #1DD394
glow-violet:          rgba(132, 62, 255, 0.16)
glow-mint:            rgba(55, 242, 174, 0.12)
```

Rules:

- `ink-*` remains the default analytics surface.
- Violet appears in homepage, champion hero, matchup hero, and selected promotional areas.
- Mint is the primary interaction accent, not a universal success color.
- Existing semantic green/amber/red tokens continue to represent confidence, caution, and risk.
- Gold remains a limited premium/rank/brand accent.

### Surface model

Use four surface levels only:

1. `page`: immersive background.
2. `section`: mostly unboxed content region.
3. `panel`: bordered analytics/data region.
4. `raised`: menus, popovers, active inspectors.

Do not add a panel merely to group two labels.

### Geometry

- Controls: 4–6 px radius.
- Analytics panels: 6–8 px radius.
- Hero/media frame: maximum 10–12 px.
- Pills only for status, tags, and compact filters.
- Primary CTA may be rectangular with a sharp/slanted detail, but remains accessible and easy to scan.

## 5. Page application

### Homepage

- Full-width immersive hero using one approved champion splash/cutout.
- Left: product promise and focused Riot ID search.
- Right/lower-right: real-looking but explicitly demo/local analytics preview.
- First viewport has one primary CTA: search.
- Follow with three scene-like sections:
  1. Understand your ranked performance.
  2. Learn a matchup through evidence and high-elo examples.
  3. Discover credible champion specialists.
- End with methodology/provenance and another compact search action.

### Public player profile

- Reduce promotional decoration.
- Use champion identity only in the profile header and champion distribution.
- Main body returns to dense ink surfaces.
- Create a `performance narrative strip`:
  `Riot facts -> SummonStats findings -> suggested practice focus`.
- Match list remains the visual anchor.

### Match detail

- Cinematic result header with champion art and team-state accent.
- Evidence timeline is the primary interaction.
- Findings are attached to evidence points rather than shown as floating AI cards.

### Champion page

- Strongest internal use of the Behance-inspired atmosphere.
- Champion splash/cutout can break the hero frame.
- Role, patch, region, and rank filters remain clearly functional.
- Build, rune, matchup, and specialist data uses restrained panels beneath the hero.

### Matchup Lab

- Versus composition with both champions at the edges.
- Center retains readable matchup selectors and evidence summary.
- Below:
  `overview -> lane phases -> pros/cons -> builds/runes -> videos -> limitations`.
- Statistical and editorial/video content are explicitly labeled.

### Specialist pages

- Use champion color atmosphere and rank accents.
- Keep tables and score components data-first.
- Avoid turning profiles into celebrity/coach marketplace pages.

### Account/Admin

- Do not use the immersive promo treatment.
- Use the core dark analytics system with minimal art.
- Privacy, authorization, disabled capability, and operational states remain visually explicit.

## 6. Data Dragon source policy

### Canonical source

Production static data and ordinary game assets use Riot's official Data Dragon CDN and version manifests as the source of truth.

Canonical categories:

- champions
- champion square icons
- champion splash/loading art when available and permitted
- items
- runes
- summoner spells
- profile icons
- localized static JSON

### Noxelis LoL_DDragon repository

Allowed role:

- development/reference mirror
- discovery of asset categories missing from the ordinary Data Dragon browsing flow
- temporary local design exploration
- historical comparison tooling isolated from production

Not allowed as the automatic production authority:

- do not fetch arbitrary `latest` files directly in browser runtime
- do not silently mix old, TFT, removed, or extra assets into current LoL screens
- do not assume every extra file has the same provenance or usage boundary as official Data Dragon
- do not make the application depend on the repository's update schedule
- do not import League logos or promotional wallpapers without an explicit provenance/usage review
- do not vendor the full repository into the web bundle

### Asset allowlist

Create a reviewed manifest:

```ts
type StaticAssetSource =
  "riot_data_dragon" | "reviewed_riot_extra" | "summonstats_original";

type StaticAssetManifestEntry = {
  assetKey: string;
  category:
    | "champion_icon"
    | "champion_splash"
    | "item_icon"
    | "rune_icon"
    | "spell_icon"
    | "profile_icon"
    | "rank_icon"
    | "role_icon"
    | "objective_icon";
  source: StaticAssetSource;
  sourceUrl: string;
  dataDragonVersion?: string;
  locale?: "en_US" | "tr_TR";
  checksum: string;
  rightsReview: "official_ddragon" | "reviewed" | "blocked";
  reviewedAt: string;
};
```

Only `official_ddragon` and `reviewed` entries may be displayed outside demo tooling.

## 7. Proposed technical architecture

```text
packages/
  static-data/
    src/
      manifest.ts
      version-resolver.ts
      champion-assets.ts
      item-assets.ts
      rune-assets.ts
      spell-assets.ts
      fallbacks.ts
      crop-presets.ts
      types.ts
apps/
  worker/
    patch-detection / manifest refresh
apps/
  web/
    server asset resolver
packages/
  ui/
    ChampionArtwork
    ChampionIcon
    ItemIcon
    RuneIcon
    RankIcon
    RoleIcon
    AssetFallback
```

### Responsibilities

`static-data`:

- resolves game patch to Data Dragon version
- handles `en_US` and `tr_TR`
- builds safe CDN references
- validates manifest shapes
- carries checksums and source metadata
- exposes controlled crop presets
- never computes gameplay statistics

`web`:

- consumes resolved asset descriptors
- does not discover untrusted asset URLs from user input
- applies Next.js image allowlists
- supplies missing-art fallbacks
- keeps version/source metadata available for methodology details

`worker`:

- polls official version manifests
- records retrieval state/checksum
- never switches production to an unreviewed mirror automatically

## 8. Asset components

### `ChampionArtwork`

Props:

```ts
type ChampionArtworkProps = {
  championId: number;
  version: string;
  variant: "splash" | "loading" | "cutout";
  cropPreset:
    "hero-left" | "hero-right" | "center" | "versus-left" | "versus-right";
  priority?: boolean;
  decorative?: boolean;
};
```

Requirements:

- server-resolved source
- dark readable overlay
- responsive `sizes`
- stable aspect ratio
- fallback art
- decorative mode uses empty alt text
- meaningful mode uses localized champion name

### `GameAssetIcon`

One generic low-level primitive for item/rune/spell/profile icons, wrapped by typed public components. It must preserve patch version and never default historical match rows to the newest icon set without disclosure.

## 9. Performance and accessibility

- Hero images use responsive formats and sizes.
- Only above-the-fold art uses priority loading.
- Decorative cutouts are removed or simplified on mobile.
- Mobile uses focal-position presets, not desktop crops squeezed into narrow screens.
- Reduced motion disables parallax, floating particles, and animated glow.
- Text and interaction contrast must pass WCAG 2.2 AA.
- Every functional icon has a localized accessible name.
- Data remains usable when all art fails to load.
- No layout shift from late image dimensions.

## 10. Testing

Add coverage for:

- official version manifest parsing
- patch-to-Data-Dragon resolution
- `en_US` / `tr_TR` paths
- missing champion/item/rune assets
- historical match version rendering
- blocked/unreviewed manifest entries
- invalid or user-controlled asset URLs
- responsive crops at 360/390/768/1024/1440
- reduced motion
- contrast and keyboard behavior
- visual snapshots with art loaded and art missing

## 11. Codex Plan Mode addition

Add this to every visual-page planning prompt:

```text
Visual reference:
Use docs/frontend/FRONTEND_VISION.md as the approved visual direction.
Interpret the Behance reference through SummonStats tokens and product hierarchy.
Do not copy its exact layouts, logo, text, coaching marketplace, or component styling.

Static asset boundary:
Use the official Riot Data Dragon pipeline as canonical.
Treat noxelisdev/LoL_DDragon as a reviewed reference/mirror only.
Do not add direct browser dependencies, arbitrary remote asset URLs, or unreviewed extra assets.
Preserve patch/version/locale/fallback behavior and asset provenance metadata.
```

## 12. First implementation sequence

1. Audit current Data Dragon helpers and duplicated URL construction.
2. Define the static asset manifest and typed resolver boundary.
3. Add shared artwork/icon primitives with missing-art behavior.
4. Add immersive color/surface tokens without changing semantic status colors.
5. Rebuild app shell and homepage.
6. Validate mobile crops, Turkish copy, reduced motion, and missing assets.
7. Continue to profile, match, champion, matchup, and specialist pages.
