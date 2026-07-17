# OTP and Statistics

Status: Specialist Score v1 specification

Last updated: 2026-07-14

## Purpose and language

SummonStats identifies observable champion specialization among current high-elo Ranked Solo/Duo players. Specialist Score is not hidden MMR, Elo, a replacement ladder, server strength, or a general measure of player skill. Official rank/LP is shown separately and may be used as a filter, sort, and final tie-breaker.

This boundary responds to Riot's prohibition on alternatives to official skill-ranking systems. Source: [Riot League game policy](https://developer.riotgames.com/docs/lol), verified 2026-07-14, classification **confirmed policy/risky feature boundary**, revalidate before score implementation, public launch, any methodology change, and every release.

## Population and window

- Queue: Ranked Solo/Duo `420` only.
- Discovery population: current official Master, Grandmaster, and Challenger entries on an enabled platform.
- Observation window: up to the latest 100 eligible matches with game start within the preceding 60 days.
- Exclude remakes/invalid matches using a versioned duration/data-quality rule; record exclusions.
- A match has patch-recency weight `1.00` for current patch, `0.65` for the immediately previous patch, and `0.35` for older matches still inside 60 days. Patch weights affect adjusted statistics/effective samples, not the raw displayed counts.

## Eligibility defaults

All values are versioned admin configuration:

- Current Master+ official Ranked Solo/Duo rank.
- At least 40 valid window matches.
- At least 25 matches on the primary champion.
- Primary champion share at least 60%.
- At least five eligible matches in the last 30 days.
- Role is the modal normalized role among primary-champion matches; role confidence is stored rather than inventing certainty.

Players failing activity requirements become inactive rather than disappearing from historical snapshots. A player is not eligible when routing, identity, match completeness, role quality, deletion suppression, or current-rank evidence is insufficient.

## Categories

| Category                 | Default rule                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------- |
| Pure OTP                 | Primary champion share ≥80% and base eligibility                                        |
| OTP                      | Primary champion share ≥60% and <80%, with base eligibility                             |
| Champion Main            | Primary champion share ≥35% and <60%; discoverable but excluded from default OTP Top 20 |
| High-Elo Specialist      | Admin-reviewed label supported by data/config, never a replacement for score            |
| Verified Professional    | Manually verified opt-in/status workflow; no automatic real-world matching              |
| Verified Content Creator | Manually verified social ownership/consent                                              |
| Inactive Specialist      | Previously eligible but fails current activity/rank window                              |

## Adjusted win rate

For each player/champion/role/region cohort:

```text
prior_alpha = prior_strength * cohort_mean
prior_beta  = prior_strength * (1 - cohort_mean)
adjusted_win_rate = (weighted_wins + prior_alpha)
                  / (weighted_games + prior_alpha + prior_beta)
```

- Default `prior_strength` is 20 effective games.
- `cohort_mean` is the weighted win rate for the same champion, role, platform/region normalization scope, and configured patch/rank window.
- If that cohort has fewer than 100 effective participant matches, fall back in order to champion-role regional cluster, champion-role global enabled regions, then role/rank global. Mark the fallback.
- Convert adjusted win rate to a percentile among eligible same-champion/role players within region. If fewer than 20 eligible players exist, shrink the percentile toward `0.5` proportional to cohort size and lower confidence.
- Display raw win rate, adjusted win rate, posterior interval, prior source/strength, and effective sample.

Use Beta posterior intervals for model disclosure and Wilson intervals as an independent display/check for raw binomial proportions. Test both against simulated edge cases.

## Specialist Score v1

Every component is normalized to `[0, 1]` before weighting:

```text
play_rate_component = weighted_primary_champion_games / weighted_valid_games

win_rate_component = adjusted_win_rate_percentile

depth_component = min(1, sqrt(raw_primary_champion_games / 100))

role_component = primary_champion_games_in_modal_role
                 / primary_champion_games_with_usable_role

activity_component = min(1, eligible_matches_last_30_days / 20)
                     * 2 ^ (-days_since_last_eligible_match / 14)

score = 100 * (
  0.35 * play_rate_component +
  0.25 * win_rate_component +
  0.20 * depth_component +
  0.10 * role_component +
  0.10 * activity_component
)
```

Round only for display; ranking uses the full value. Official tier/LP does not enter the score. Tie-break order is higher confidence, more recent eligible match, higher primary-champion games, then official ladder order.

## Confidence

Confidence is separate from score:

```text
sample = min(1, effective_primary_games / 60)
cohort = min(1, eligible_same_champion_role_players / 50)
role = usable_role_assignments / primary_champion_games
recency = 2 ^ (-days_since_last_eligible_match / 30)
completeness = successfully_normalized_required_matches / expected_window_matches

confidence_numeric = weighted_geometric_mean(
  sample: 0.30,
  cohort: 0.20,
  role: 0.15,
  recency: 0.15,
  completeness: 0.20
)
```

- High: `>=0.80`; medium: `>=0.60`; low: below `0.60`.
- Default Top 20 requires medium confidence. Low-confidence entries remain visible only when users explicitly include them.
- Methodology, configuration, source watermark, calculation time, and limitations are stored with each snapshot.

## Global comparison

Riot data does not establish a defensible conversion between regional ladder strength. Therefore:

- Do not create a server-strength coefficient.
- Normalize cohort-based win-rate percentiles within region.
- Keep play rate, depth, role consistency, and activity as observable specialization components.
- Display platform/region and confidence next to every global entry.
- Label global results “specialization comparison across enabled regions,” not “best players in the world.”
- Allow sorting by official rank/LP, but label it as official ladder context rather than score.

## Build, rune, and matchup statistics

- Key every aggregate by queue, champion, normalized role, opponent where applicable, patch window, enabled region scope, rank bracket, duration bucket, scenario, and source cohort.
- Base scenario weighting target: 55% Challenger OTP, 20% Master/Grandmaster OTP, 15% verified professional, 10% general high-elo.
- A cohort unavailable or below its minimum sample contributes no fabricated observations; redistribute its weight proportionally across eligible cohorts and disclose the resulting distribution.
- Verified professional data exists only for manually verified Riot accounts and their ordinary approved match data.
- Minimum display thresholds default to 30 effective matches; medium confidence begins at 100 and high at 300, subject to interval width and data quality.

## Bias controls

| Bias/problem                 | Control                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| Low sample                   | Bayesian shrinkage, intervals, minimum display sample, confidence                               |
| Survivorship                 | Include all discovered eligible matches, not only winners or completed builds                   |
| Win-more items               | Stratify by nearest prior measurable economy/team state and purchase time; no causal language   |
| Completion timing            | Compare within duration and purchase-time buckets; include incomplete paths in funnel counts    |
| Patch mixing                 | Patch weights and explicit patch range; suppress after disruptive changes until sample recovers |
| Role contamination           | Versioned role normalization and minimum role confidence                                        |
| Lane swaps/opponent mismatch | Confidence-based pairing; exclude ambiguous matchup rows                                        |
| Repeated-player dominance    | Show player count and cap per-player contribution in general aggregate views                    |
| Region mixture               | Disclose region distribution; normalize only explicitly defined components                      |
| Multiple testing             | Avoid “significant” labels without correction; prefer intervals/effect estimates                |

## Validation

- Unit-test formula bounds, monotonicity, category thresholds, tie-breaks, patch weights, decay, and fallbacks.
- Property tests: increasing play rate/depth/activity with other inputs fixed cannot reduce score; rank/LP changes cannot change score.
- Simulations cover 25–100 games, extreme raw win rates, sparse cohorts, patch transitions, inactivity, and missing roles.
- Golden snapshots assert deterministic output by `methodologyVersion` and `configurationVersion`.
- Backtests compare rank stability and interval calibration; they do not optimize for engagement or a preconceived player order.
- Independent review signs off policy language and statistical methodology before publication.
