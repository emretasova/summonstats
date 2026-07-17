# Account Page Specifications

Status: FE-5 implemented; activation remains gated
Last updated: 2026-07-17

All account routes are private, no-store, and fail closed. They retain the exact
same-origin BFF allowlist, cookie handling, origin enforcement, and ownership
gates. No private fixture fallback is permitted.

## A01 — Sign-in

- Route: `/{locale}/sign-in`.
- States: disabled, misconfigured, email form, sent, expired, rate limited,
  safe error.
- Acceptance: email provider is called only behind the existing Auth.js gate;
  Riot ownership is never implied.

## A02 — Account overview

- Route: `/{locale}/account`.
- Data: account self and capability summary only.
- Acceptance: signed-out/unauthorized/ready are distinct; child collections are
  not loaded by the shared layout.

## A03 — Saved players

- Route: `/{locale}/account/saved/players`.
- Data: existing BFF list/remove contracts.
- Acceptance: public profile save is primary; opaque ID input is not promoted;
  saving never proves ownership.
- Status: public profile save action now calls the exact same-origin BFF and
  renders signed-out/rate-limit/unavailable/error outcomes without fallback.

## A04 — Saved matchups

- Route: `/{locale}/account/saved/matchups`.
- Data: existing BFF list/remove contracts with P09 navigation.
- Acceptance: loading, empty, stale, rate-limit, and mutation error are explicit.

## A05 — Progress

- Route: `/{locale}/account/progress`.
- Data: personal-analysis contract.
- Gate: verified ownership and minimum benchmark samples.
- Acceptance: computed/suppressed states, categories, findings, and weekly
  summary remain private and evidence-first.

## A06 — Goals

- Route: `/{locale}/account/goals`.
- Data: existing create/update goal contracts.
- Acceptance: clients cannot write current score or achievement; irreversible
  operations require clear confirmation.

## A07 — Explanations

- Route: `/{locale}/account/explanations`.
- Data: existing bounded explanation request contract.
- States: queued, processing, generated, deterministic fallback, failed.
- Acceptance: no arbitrary prompt; source findings precede generated wording.

## A08 — Preferences

- Route: `/{locale}/account/preferences`.
- Data: locale, timezone, consent mutation contracts.
- Acceptance: EN/TR parity, explicit success/error, and no optimistic claim after
  a rejected mutation.

## A09 — Devices

- Route: `/{locale}/account/devices`.
- Data: device list/revoke and current-session logout.
- Acceptance: public keys/credentials are never rendered; current device and
  revocation result are accessible.

## A10 — Privacy

- Route: `/{locale}/account/privacy`.
- Data: export/deletion requests and status/download states.
- Acceptance: accepted/progress/download/expired/error are explicit; deletion
  uses an irreversible confirmation and preserves immediate session revocation.
- Contract correction: the current API exposes accepted-request and export
  download contracts, but no privacy-request status read. Accepted and error
  states are implemented; progress/download-ready/expired presentation remains
  contract gated rather than fabricated.

## Migration seam

`AccountDashboard.tsx` was removed after every semantic subroute received a
route-scoped presenter. Disabled BFF behavior and account-ready presentation
are both covered in browser tests; the ready case intercepts the network
contract and does not add a private fixture provider to application code.
