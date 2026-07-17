# Frontend Page Specification Template

Status: Required before page implementation
Last updated: 2026-07-16

Copy this template into the appropriate file under `docs/frontend/pages/`.

## `<ID> — <name>`

- Route:
- Phase:
- Owner:
- Status: `planned | in_progress | review | accepted | blocked`
- Data modes:
- Required contracts:
- External gates:

### User outcome

State the single product task the page must make possible.

### Data and view model

- Provider selection:
- Input contracts:
- View-model fields:
- Restricted fields explicitly excluded:
- Freshness/methodology disclosures:

### Semantic sections

List product-meaning sections. Do not specify colors, grids, or CSS classes.

### State matrix

Cover `ready`, `loading`, `refreshing`, `queued`, `running`, `stale`, `empty`,
`insufficient_sample`, `invalid_input`, `not_found`, `rate_limited`,
`upstream_unavailable`, `deleted_or_suppressed`, `policy_disabled`,
`capability_gated`, authorization states, and safe `error` where applicable.

### Server/client boundary

Document server loaders and the smallest interactive client islands. Components
must not fetch merely because they render data.

### Localization and accessibility

- EN/TR keys and formatting requirements.
- Page title and landmark/heading outline.
- Keyboard/focus/live-region behavior.
- Long Turkish copy, long Riot ID, 200% zoom, and reduced-motion behavior.

### Responsive and performance

Record 360/390/768/1024/1280/1440 behavior, art/media budgets, layout-shift
prevention, and route bundle constraints.

### Tests

- Unit/view-model/state mapping:
- Contract/provider boundary:
- Browser/E2E:
- Accessibility/manual screen reader:
- Visual/profile/missing-art/reduced-motion:

### Acceptance criteria

Use observable outcomes. Unsupported data must render an explicit gate rather
than a placeholder presented as fact.

### Rollback

Name the presenter/import/config seam that restores the previously accepted
surface without changing data or security behavior.
