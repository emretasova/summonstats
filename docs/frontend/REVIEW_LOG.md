# Frontend Review Log

Status: Active
Last updated: 2026-07-17

| Review       | Scope                                              | Status                     | Evidence                                                                                                           | Remaining gate                                |
| ------------ | -------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| FE-0         | Audit, page map, specifications, nested doc checks | Implemented                | [Audit](AUDIT.md), [page map](PAGE_MAP.md)                                                                         | None                                          |
| FE-1         | Replaceable design and static-asset foundation     | Implemented                | Complete primitive/gaming recipe inventory, registry, UI/static-data tests, production-404 Design Lab              | Optional video after rights/tool review       |
| FE-2         | Locale-correct shared shell and state system       | Implemented                | E2E, axe, reviewed visual baselines                                                                                | Manual screen-reader review                   |
| FE-3         | Signed-out homepage and safe atmosphere            | Implemented                | Typed presenter, poster fallback, no source-video request                                                          | Optional transcoding after rights/tool review |
| FE-4         | Public analytics semantic routes                   | Implemented                | P03-P14, local P03-P11 mirrors, save actions, isolated providers, capability gates                                 | Public provider activation                    |
| FE-5         | Account route decomposition                        | Implemented                | A01-A10 routes, BFF-derived disabled/ready states, mocked-network ready tests                                      | Managed-session evidence; privacy status read |
| FE-6         | Admin contract gate audit                          | Closed by gate             | No `/admin`; required contracts documented                                                                         | Admin authz/read contracts                    |
| FE-7         | Companion review-theme alignment                   | Implemented for C01        | Shared profile/tokens, responsive and reduced-motion styles                                                        | Riot review before C02                        |
| FE-8         | Compatibility and dead-code closure                | Implemented                | Legacy CSS/components/Tailwind removed; final production-server matrix passes 54/54 checks and 12 visual baselines | Manual screen-reader/zoom review              |
| Asset rights | `logo.png`, landing video                          | Pending owner/legal review | Typed manifest records `review_only`                                                                               | Blocks public production use                  |

The [closure matrix](CLOSURE_MATRIX.md) is the canonical current-state detail.

## Review rules

- A page can enter implementation only when its spec identifies contracts,
  unsupported sections, state matrix, tests, and rollback seam.
- Visual snapshots are updated only after a named design review.
- Passing automated tests does not approve Riot policy, asset rights, legal
  copy, or public activation.
- Completion claims must match `docs/IMPLEMENTATION_STATUS.md`.
