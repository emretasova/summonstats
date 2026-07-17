# Operations and Future Page Specifications

Status: C01 implemented; O01-O08 and C02 remain contract/approval gated
Last updated: 2026-07-16

## O01-O08 — Admin workspace

| ID  | Surface              | Required before implementation                                |
| --- | -------------------- | ------------------------------------------------------------- |
| O01 | Admin shell          | Admin self/authz read contract and server authorization       |
| O02 | Operations           | Health, queue, Riot budget, freshness, projection-lag reads   |
| O03 | Jobs                 | Safe paginated list/detail/replay contracts                   |
| O04 | DLQ                  | List/detail contract; current known-ID replay is insufficient |
| O05 | Config/flags         | Versioned read/diff/mutation and critical approval model      |
| O06 | Verification         | Consent/evidence/review contracts plus Riot approval          |
| O07 | Audit                | Safe paginated audit read contract                            |
| O08 | Method/config review | Method versions, calibration, activation blocker reads        |

Admin routes use `/admin/*`, no locale segment, no-store responses, and a dense
server-authorized shell. A literal-disabled capability cannot be enabled from UI.
Until each contract exists, the corresponding route is not created.

## C01 — Companion review

- Surface: existing `apps/companion` Vite fixture.
- Outcome: review the safe second-screen information hierarchy under
  `immersive-esports-v1` tokens.
- Acceptance: Game Client, relay, pairing, Tauri, and distribution stay visibly
  disabled; CSP continues blocking connections.
- Phase: FE-7, not FE-1.

## C02 — Live second screen

- Status: blocked pending Riot review, transport, secure pairing, relay, native
  packaging, and privacy approval.
- No implementation or activation is authorized by frontend work.

## E01 — Expansion status

- Data: existing read-only expansion capability contract.
- Status: no public/admin route until admin authorization exists.
- Acceptance: all regions/commercial/verification capabilities remain fail
  closed and no eligibility result activates a capability.
