# Local Riot API Data Report

Status: Private local-development snapshot; sanitized for repository documentation

Generated: 2026-07-16 06:10 UTC

This report makes the first owner-selected TR1 ingestion readable without retaining the Riot ID, PUUID, upstream match IDs, API key, or raw response bodies. It is a point-in-time engineering snapshot, not a permanent player profile or a statistical claim about long-term performance.

## Data scope

| Property                  | Snapshot value                                            |
| ------------------------- | --------------------------------------------------------- |
| Platform                  | TR1                                                       |
| Queue                     | Ranked Solo/Duo (`420`)                                   |
| Public response state     | Fresh                                                     |
| Summoner level            | 176                                                       |
| Profile icon ID           | 22                                                        |
| Current Ranked Solo entry | Not returned                                              |
| Match sample              | Latest 20 queue-420 matches returned by MATCH-V5          |
| Match date range          | 2025-01-02 19:55 UTC – 2025-09-19 20:39 UTC               |
| Champion-name dictionary  | Data Dragon `16.14.1`, Turkish locale                     |
| Identity fields omitted   | Riot ID, PUUID, encrypted identifiers, upstream match IDs |

`Current Ranked Solo entry: Not returned` means the normalized LEAGUE-V4 response contained no current `RANKED_SOLO_5x5` row at capture time. It must not be interpreted as hidden MMR or a historical-rank statement.

## API collection summary

| Riot source               | Route    | Data retained by SummonStats                                                            | Sanitized local result                                |
| ------------------------- | -------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| ACCOUNT-V1                | Regional | Current Riot identity projection, restricted PUUID envelope and opaque public player ID | One account resolved; direct identifiers omitted here |
| SUMMONER-V4               | Platform | Profile icon ID and summoner level                                                      | TR1, level 176, icon 22                               |
| LEAGUE-V4                 | Platform | Current Ranked Solo tier/division/LP/wins/losses when present                           | Zero current Ranked Solo rows                         |
| CHAMPION-MASTERY-V4       | Platform | Champion ID, mastery level, points and last-play timestamp                              | 153 latest mastery rows                               |
| MATCH-V5 IDs              | Regional | Queue-420 match references used only inside restricted ingestion                        | 20 match references                                   |
| MATCH-V5 match            | Regional | Match metadata and normalized participant results                                       | 20 matches and 200 participants                       |
| MATCH-V5 timeline         | Regional | Approved timeline events and item purchase paths                                        | 17,004 events and 200 item paths                      |
| Deterministic projections | Internal | Champion-role, matchup and eligible specialist projections                              | 155 champion-role, 198 matchup, 0 specialist rows     |

Zero specialist rows is expected for this snapshot because Specialist Score publication has current-rank, activity, sample, champion-share and other eligibility gates. It is not an ingestion failure.

## Twenty-match overview

| Metric              |        Value |
| ------------------- | -----------: |
| Matches             |           20 |
| Wins                |           13 |
| Losses              |            7 |
| Win rate            |        65.0% |
| Total kills         |          132 |
| Total deaths        |          147 |
| Total assists       |          199 |
| Aggregate KDA ratio |         2.25 |
| Average kills       |          6.6 |
| Average deaths      |          7.4 |
| Average assists     |         10.0 |
| Average duration    | 31.6 minutes |

Aggregate KDA is `(kills + assists) / deaths` across the displayed sample. Win rate and KDA are descriptive only: the 20 matches span multiple patches and a sparse date range.

## Role distribution

| Normalized role | Turkish label | Matches | Wins | Win rate |
| --------------- | ------------- | ------: | ---: | -------: |
| UTILITY         | Support       |       7 |    5 |    71.4% |
| MIDDLE          | Orta koridor  |       5 |    5 |   100.0% |
| TOP             | Üst koridor   |       4 |    1 |    25.0% |
| BOTTOM          | Alt koridor   |       4 |    2 |    50.0% |

Role values are the normalized MATCH-V5 role fields. They describe the recorded matches and do not prove lane intent with certainty.

## Match table

Upstream match identifiers and participant identities are deliberately omitted. Patch displays the major/minor portion of the recorded game version.

| No. | Start (UTC)      | Patch | Champion   | Role    | Result |    K / D / A |  KDA | Duration |
| --: | ---------------- | ----- | ---------- | ------- | ------ | -----------: | ---: | -------: |
|   1 | 2025-09-19 20:39 | 15.18 | Nami       | Support | Loss   |  2 / 10 / 24 | 2.60 | 41.4 min |
|   2 | 2025-03-29 18:00 | 15.6  | Draven     | Bot     | Loss   |    2 / 9 / 2 | 0.44 | 23.6 min |
|   3 | 2025-03-23 13:44 | 15.6  | Tahm Kench | Support | Win    |   1 / 3 / 12 | 4.33 | 24.1 min |
|   4 | 2025-03-23 13:16 | 15.6  | Sion       | Support | Win    |   3 / 5 / 13 | 3.20 | 21.2 min |
|   5 | 2025-03-11 20:03 | 15.5  | Sivir      | Bot     | Win    |   4 / 9 / 12 | 1.78 | 35.0 min |
|   6 | 2025-03-11 19:26 | 15.5  | Tahm Kench | Support | Win    |   9 / 4 / 27 | 9.00 | 28.5 min |
|   7 | 2025-03-11 19:04 | 15.5  | Ashe       | Support | Loss   |    1 / 5 / 2 | 0.60 | 15.3 min |
|   8 | 2025-01-08 19:26 | 14.24 | Vayne      | Bot     | Win    |  18 / 7 / 13 | 4.43 | 36.1 min |
|   9 | 2025-01-07 17:49 | 14.24 | Ekko       | Mid     | Win    |   11 / 9 / 3 | 1.56 | 39.5 min |
|  10 | 2025-01-06 19:52 | 14.24 | Karma      | Support | Win    |  10 / 9 / 15 | 2.78 | 38.3 min |
|  11 | 2025-01-06 18:23 | 14.24 | Vladimir   | Mid     | Win    |    0 / 4 / 7 | 1.75 | 28.4 min |
|  12 | 2025-01-05 19:52 | 14.24 | Vladimir   | Mid     | Win    |    9 / 2 / 5 | 7.00 | 28.1 min |
|  13 | 2025-01-05 16:48 | 14.24 | Sylas      | Mid     | Win    |    3 / 5 / 3 | 1.20 | 25.0 min |
|  14 | 2025-01-05 13:36 | 14.24 | Zed        | Mid     | Win    | 10 / 15 / 11 | 1.40 | 48.6 min |
|  15 | 2025-01-05 12:42 | 14.24 | Warwick    | Top     | Loss   | 15 / 14 / 10 | 1.79 | 43.1 min |
|  16 | 2025-01-04 22:40 | 14.24 | Jinx       | Bot     | Loss   |    5 / 5 / 1 | 1.20 | 19.1 min |
|  17 | 2025-01-04 22:07 | 14.24 | Jax        | Top     | Loss   |    8 / 7 / 5 | 1.86 | 24.7 min |
|  18 | 2025-01-04 21:19 | 14.24 | Cho'Gath   | Top     | Loss   |   9 / 12 / 7 | 1.33 | 40.7 min |
|  19 | 2025-01-03 20:19 | 14.24 | Warwick    | Top     | Win    |    4 / 8 / 8 | 1.50 | 34.1 min |
|  20 | 2025-01-02 19:55 | 14.24 | Senna      | Support | Win    |   8 / 5 / 19 | 5.40 | 36.1 min |

MATCH-V5 also supplied item IDs for these rows. They are normalized into participant and item-path projections but omitted from this table to keep it readable; item-name rendering should use the Data Dragon version selected for the match patch rather than silently applying the latest dictionary.

## Latest top-ten mastery snapshot

Mastery observed at 2026-07-16 06:04:23 UTC. Mastery last-play timestamps can include games outside Ranked Solo/Duo, so they do not need to fall inside the queue-420 match-table range.

| Rank | Champion     | Champion ID | Mastery level | Mastery points | Last played (UTC) |
| ---: | ------------ | ----------: | ------------: | -------------: | ----------------- |
|    1 | Neeko        |         518 |            14 |        120,458 | 2026-06-13 14:59  |
|    2 | Tristana     |          18 |             9 |         72,411 | 2026-02-14 15:33  |
|    3 | Veigar       |          45 |             7 |         43,581 | 2026-06-15 18:54  |
|    4 | Jax          |          24 |             6 |         34,590 | 2026-06-12 16:34  |
|    5 | Jayce        |         126 |             5 |         31,106 | 2026-06-24 13:59  |
|    6 | Brand        |          63 |             5 |         30,734 | 2026-06-23 22:09  |
|    7 | Miss Fortune |          21 |             5 |         27,546 | 2026-03-07 18:32  |
|    8 | Morgana      |          25 |             5 |         26,774 | 2026-06-20 21:04  |
|    9 | Aphelios     |         523 |             5 |         25,584 | 2026-03-12 18:22  |
|   10 | Cho'Gath     |          31 |             5 |         25,104 | 2026-06-01 12:05  |

## Normalized PostgreSQL snapshot

| Projection/table area      |   Rows | Meaning                                          |
| -------------------------- | -----: | ------------------------------------------------ |
| Riot accounts              |      1 | One restricted identity with an opaque public ID |
| Platform memberships       |      1 | Correct TR1 membership                           |
| Current rank snapshots     |      0 | No current Ranked Solo row was normalized        |
| Latest mastery snapshots   |    153 | One row per returned champion mastery            |
| Normalized matches         |     20 | Queue `420` only                                 |
| Normalized participants    |    200 | Ten participants per match                       |
| Normalized timeline events | 17,004 | Approved normalized event subset                 |
| Normalized item paths      |    200 | One participant purchase path per match          |
| Champion-role aggregates   |    155 | Versioned recomputable projections               |
| Matchup aggregates         |    198 | Approximate role/matchup projections             |
| Specialist projections     |      0 | Eligibility gates did not pass                   |

The row counts are not all direct Riot API object counts: champion-role, matchup and specialist rows are deterministic SummonStats projections derived from normalized Riot facts.

## Field-level data dictionary

| Source              | Important upstream fields used                                                                                                  | Normalized/public treatment                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| ACCOUNT-V1          | `gameName`, `tagLine`, `puuid`                                                                                                  | Current Riot ID is refreshable; PUUID is encrypted/keyed and never public              |
| SUMMONER-V4         | `puuid`, `profileIconId`, `summonerLevel`, `revisionDate`                                                                       | Profile metadata only; current ingestion does not require a summoner ID                |
| LEAGUE-V4           | `queueType`, `tier`, `rank`, `leaguePoints`, `wins`, `losses`                                                                   | Only `RANKED_SOLO_5x5` is retained for this MVP                                        |
| CHAMPION-MASTERY-V4 | `championId`, `championLevel`, `championPoints`, `lastPlayTime`                                                                 | Non-negative mastery level; current snapshot is queryable by platform account          |
| MATCH-V5 IDs        | Restricted match ID array plus queue/start/count query                                                                          | Upstream IDs are encrypted/keyed; public API exposes opaque `mat_` identifiers         |
| MATCH-V5 match      | Version, timestamps, duration, participants, champion/role/result/KDA/creep score/items/perks and approved end-state statistics | Queue-420 normalized match and participant projections                                 |
| MATCH-V5 timeline   | Frames, event types/timestamps, participants, items, objectives and approved actor/target references                            | Versioned normalized events and purchase paths; raw response remains retention-bounded |

## Official source metadata

| Claim/source                    | Official URL                                                                                                                                                                                | Verified   | Classification                                                          | Revalidation trigger                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Riot ID to PUUID resolution     | [ACCOUNT-V1](https://developer.riotgames.com/apis#account-v1)                                                                                                                               | 2026-07-16 | Confirmed endpoint family and observed live contract                    | Before every private/public release or account DTO drift          |
| Profile metadata by PUUID       | [SUMMONER-V4](https://developer.riotgames.com/apis#summoner-v4/GET_getByPUUID)                                                                                                              | 2026-07-16 | Confirmed endpoint and observed live DTO                                | Before release, endpoint change or missing-field contract failure |
| League entries by PUUID         | [LEAGUE-V4](https://developer.riotgames.com/apis#league-v4/GET_getLeagueEntriesByPUUID)                                                                                                     | 2026-07-16 | Confirmed endpoint and observed live response                           | Before release, ranked schema change or route failure             |
| Champion mastery by PUUID       | [CHAMPION-MASTERY-V4](https://developer.riotgames.com/apis#champion-mastery-v4/GET_getAllChampionMasteries)                                                                                 | 2026-07-16 | Confirmed endpoint and observed live response                           | Before release or mastery field/level behavior change             |
| Match IDs, match and timeline   | [MATCH-V5](https://developer.riotgames.com/apis#match-v5)                                                                                                                                   | 2026-07-16 | Confirmed endpoint family and observed queue-420 responses              | Before release, queue/DTO/routing change or parser failure        |
| Champion names and version list | [Data Dragon versions](https://ddragon.leagueoflegends.com/api/versions.json) and [16.14.1 Turkish champion data](https://ddragon.leagueoflegends.com/cdn/16.14.1/data/tr_TR/champion.json) | 2026-07-16 | Confirmed official static-data snapshot; Data Dragon may lag live patch | Every patch and whenever match/Data Dragon versions differ        |

See [API and Data Sources](API_AND_DATA_SOURCES.md), [Data Model](DATA_MODEL.md), and [Security and Privacy](SECURITY_AND_PRIVACY.md) for the durable architecture and policy boundaries.
