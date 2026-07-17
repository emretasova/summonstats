# Frontend Visual Decisions

Status: Active review record
Last updated: 2026-07-17

## Accepted

- `immersive-esports-v1` is the only active design profile.
- Ink/graphite analytics surfaces, restrained mint actions and controlled
  violet atmosphere define the current profile.
- Public analytics pages may use champion atmosphere; account, privacy and
  future admin pages do not use promotional art.
- The homepage uses a static review poster today. No MP4/WebM request is made;
  mobile and reduced-motion behavior is therefore fail-safe.
- Data Dragon assets are pinned and locale aware. Missing assets render a local
  fallback without hiding labels or metrics.
- Match findings remain attached to deterministic evidence and limitations.
- Specialist Score is labeled as observable specialization, never skill/MMR.

## Rejected

- League Client imitation, heavy glassmorphism, universal purple tint, neon
  status overload, oversized pill controls, arbitrary remote art and runtime
  Data Dragon `latest`.
- Decorative AI chat surfaces, causal item wording, hidden-state claims and
  nonfunctional controls.
- Updating visual snapshots without reviewing the named route/state/profile.

## Evidence

- Shared tokens and recipes contain the visual constants; feature TS/TSX files
  contain no direct hex or pixel styling values.
- Visual baselines cover discovery, player, match, champion, matchup,
  specialist, account disabled/ready, local gate, policy-disabled and
  missing-art states.
- Automated media checks prove that homepage routes request no MP4/WebM source.

## Pending owner review

- Rights and Riot-brand-similarity review for the logo and atmosphere source.
- Manual EN/TR screen-reader, browser 200% zoom and final visual sign-off.
