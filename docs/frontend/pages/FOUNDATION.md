# Foundation Page Specifications

Status: FE-1/FE-2 implemented; manual assistive-technology review remains
Last updated: 2026-07-17

These specifications use the shared requirements in
[PAGE_SPEC_TEMPLATE.md](../PAGE_SPEC_TEMPLATE.md).

## F00 — Design architecture and registry

- Surface: development-only `/__design` plus shared registry.
- Outcome: preview stable UI contracts under a named design profile without
  changing route/data/domain behavior.
- Data: deterministic local review fixtures only; no network requests.
- Required states: active profile, preview profile, unknown profile rejection,
  long Turkish copy, missing art, and reduced motion.
- Server/client: route gate is server-side. Profile selection is static in FE-1.
- Acceptance: production returns 404; only an `active` profile can be selected
  for production; adding/removing a preview profile changes no route loader.
- Tests: registry identity/status invariants and production gate.
- Rollback: remove the root profile attribute and UI stylesheet import.

## F01 — Core primitives

- Surface: Design Lab component matrix.
- Outcome: provide semantic, accessible, unskinned contracts for controls,
  badges, dialogs, navigation, progress, tables, skeletons, and form errors.
- State: disabled, invalid, busy, selected, expanded, and focus-visible.
- Server/client: primitives are server-compatible by default. Stateful behavior
  remains native HTML or enters a feature-owned client island later.
- Acceptance: no primitive contains route/data fetching or raw product copy;
  labels and error relationships remain accessible.
- Tests: prop/semantic output and disabled/busy behavior.
- Rollback: legacy components remain exported during compatibility.
- Closure: the complete F01 inventory now includes explicit icon/search/
  checkbox/radio/popover/drawer/table primitives; the Design Lab exercises the
  native contracts.

## F02 — Data and gaming recipes

- Surface: Design Lab recipe matrix.
- Outcome: compose stable primitives into search, panel, metric, finding,
  confidence, freshness, match, build, rune, and specialist-score contracts.
- Data: presentation-ready view-model values only; never raw Riot DTOs.
- State: ready/stale/empty/insufficient/gated/error variants use shared state
  mapping.
- Acceptance: recipes carry no score calculation and every metric can expose
  source/sample/confidence/method/freshness metadata.
- Tests: state mapping exhaustiveness and recipe semantics.
- Rollback: page routes continue using the legacy four UI exports in FE-1.
- Closure: shared gaming recipes now cover asset, rank/role, data label,
  freshness, sample/confidence, match, build, rune, finding/evidence, video
  preview and versus presentation contracts.

## F03 — Global app shell

- Surface: localized demo/local/account layouts.
- Outcome: one semantic shell contract with explicit data-mode/policy slots.
- Status: implemented in FE-2; later page migrations consume this shell without
  changing provider selection.
- Data: locale and authorization summary only; no page collection loading.
- Acceptance: skip link, landmarks, mobile navigation, locale switch, global
  search, footer, and disclosure banners work in EN/TR.
- Rollback: retain current `SiteShell` for one milestone.

## F04 — Motion and atmosphere

- Surface: shared `AtmosphereMedia`, `Reveal`, `FloatLayer`, and
  `ReducedMotionBoundary` recipes.
- Outcome: decorative motion can be removed without losing content or actions.
- Data: reviewed media descriptors only.
- State: video available/failed, static poster, mobile, and reduced motion.
- Acceptance: one autoplay atmosphere video at most; mobile/reduced-motion uses
  static media; source media is not shipped uncompressed; rights gate is
  enforced before public production.
- Tests: media policy and descriptor/fallback behavior.
- Rollback: gradient/poster fallback requires no route change.
