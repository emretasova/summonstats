# Immersive Esports v1 Design Profile

Status: Active for demo, local development, account, and companion review
Last reviewed: 2026-07-17

## Registry identity

- Profile: `immersive-esports-v1`
- Theme: `immersive-esports-v1`
- Component recipes: `analytics-core-v1`
- Layout recipes: `immersive-layouts-v1`
- Motion presets: `restrained-motion-v1`
- Art direction: `review-media-v1`

The typed registry allows one active profile and any number of preview profiles.
Production rejects preview profiles. Routes, providers, view models,
localization, telemetry, authorization and API contracts do not import this
brief or profile-specific visual values.

## Visual contract

- Ink/graphite is the default analytics surface.
- Mint is the primary interaction accent, not a universal success color.
- Violet atmosphere is restricted to discovery, champion and matchup scenes.
- Data density is expressed through alignment, typography and fine borders;
  panels are not added for decoration.
- Evidence precedes interpretation and action.
- Account/admin/privacy surfaces remain dense and low-decoration.

The canonical visual rationale is [FRONTEND_VISION.md](../FRONTEND_VISION.md).
Token and component behavior is defined by the shared UI package rather than
page-local hex, spacing, radius or timing values.

## Media and rights

- Official pinned Data Dragon is the canonical game-art source.
- Missing game art must preserve dimensions and data usability.
- The user-provided logo and atmosphere source remain `review_only`.
- Review-only media may appear in demo/local review but public production must
  reject it until owner/legal/Riot-similarity review changes the manifest state.
- Mobile and reduced-motion layouts use static media. The original 33.8 MB
  source video is never served from the web public directory.

## Responsive and accessibility behavior

- Layout recipes reflow at content-driven breakpoints and are verified at 360,
  390, 640 (200% zoom equivalent), 768, 1024, 1280 and 1440 CSS pixels.
- Decorative art is ignored by assistive technology.
- Functional icons require localized accessible names.
- Content and actions remain complete when motion and remote art are absent.
- Focus, landmarks, tables, live states and reduced motion follow the shared
  foundation contract.

## Change and rollback

To replace this profile, add a preview registry entry, theme tokens, recipe
styles, reviewed art descriptors and profile snapshots. Compare the same EN/TR
view models in Design Lab. After approval, change the versioned active-profile
configuration. Rollback restores the previous active profile; no route,
provider, contract or business rule changes.
