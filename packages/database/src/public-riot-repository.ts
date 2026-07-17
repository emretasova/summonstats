import type {
  ChampionRoleStatistics,
  MatchDetail,
  MatchupAggregate,
  PlayerMatchList,
  PlayerSummary,
  RefreshJobStatus,
  SpecialistBoard,
  SpecialistProfile,
} from "@summonstats/contracts";
import type { Platform } from "@summonstats/contracts/platform";
import { and, desc, eq, lt, type SQL } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  championMasterySnapshots,
  championRoleAggregates,
  jobRuns,
  matchupAggregates,
  normalizedItemPaths,
  normalizedMatches,
  normalizedMatchParticipants,
  rankSnapshots,
  riotAccounts,
  riotPlatformAccounts,
  specialistProjections,
  type StoredAggregateMetric,
} from "./schema";

type PublicRole = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";

function iso(value: Date) {
  return value.toISOString();
}

function staleAt(value: Date, minutes: number) {
  return new Date(value.getTime() + minutes * 60_000).toISOString();
}

function matchCursor(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    throw new Error("Match cursor is invalid.");
  }
  return parsed;
}

function metricEnvelope(input: {
  metric: StoredAggregateMetric;
  championId?: number;
  role?: PublicRole;
  rankBand: string;
  patchRange: string;
  platform: Platform | null;
  generatedAt: Date;
  limitations: string[];
}) {
  return {
    value: input.metric.value,
    sampleSize: input.metric.sampleSize,
    cohort: {
      championId: input.championId,
      role: input.role,
      rankBand: input.rankBand,
      patchRange: input.patchRange.split(",").filter(Boolean),
      regions: input.platform ? [input.platform] : [],
    },
    confidence: input.metric.confidence,
    methodologyVersion: input.metric.methodologyVersion,
    generatedAt: iso(input.generatedAt),
    limitations: input.limitations,
  };
}

export function createPublicRiotReadRepository(db: SummonStatsDatabase) {
  async function getPlayer(playerId: string): Promise<PlayerSummary | null> {
    const [player] = await db
      .select({
        riotAccountId: riotAccounts.id,
        playerId: riotAccounts.publicId,
        gameName: riotAccounts.currentGameName,
        tagLine: riotAccounts.currentTagLine,
        identityAt: riotAccounts.identityRefreshedAt,
        platformAccountId: riotPlatformAccounts.id,
        platform: riotPlatformAccounts.platform,
        summonerLevel: riotPlatformAccounts.summonerLevel,
        profileIconId: riotPlatformAccounts.profileIconId,
        platformAt: riotPlatformAccounts.lastResolvedAt,
      })
      .from(riotAccounts)
      .innerJoin(
        riotPlatformAccounts,
        eq(riotPlatformAccounts.riotAccountId, riotAccounts.id),
      )
      .where(
        and(
          eq(riotAccounts.publicId, playerId),
          eq(riotAccounts.lifecycleState, "active"),
        ),
      )
      .orderBy(desc(riotPlatformAccounts.lastResolvedAt))
      .limit(1);
    if (!player) return null;
    const [rank] = await db
      .select()
      .from(rankSnapshots)
      .where(eq(rankSnapshots.platformAccountId, player.platformAccountId))
      .orderBy(desc(rankSnapshots.observedAt))
      .limit(1);
    const [mastery] = await db
      .select({ observedAt: championMasterySnapshots.observedAt })
      .from(championMasterySnapshots)
      .where(
        eq(
          championMasterySnapshots.platformAccountId,
          player.platformAccountId,
        ),
      )
      .orderBy(desc(championMasterySnapshots.observedAt))
      .limit(1);
    const [latestMatch] = await db
      .select({ observedAt: normalizedMatches.updatedAt })
      .from(normalizedMatchParticipants)
      .innerJoin(
        normalizedMatches,
        eq(normalizedMatches.id, normalizedMatchParticipants.matchId),
      )
      .where(
        eq(normalizedMatchParticipants.riotAccountId, player.riotAccountId),
      )
      .orderBy(desc(normalizedMatches.gameStartedAt))
      .limit(1);
    const generatedAt = new Date();
    return {
      playerId: player.playerId,
      platform: player.platform,
      currentRiotId: { gameName: player.gameName, tagLine: player.tagLine },
      summonerLevel: player.summonerLevel ?? 0,
      profileIconId: player.profileIconId ?? undefined,
      officialRank: rank
        ? {
            queue: "RANKED_SOLO_5x5",
            tier: rank.tier,
            division:
              (rank.division as "I" | "II" | "III" | "IV" | null) ?? undefined,
            leaguePoints: rank.leaguePoints,
            wins: rank.wins,
            losses: rank.losses,
          }
        : undefined,
      responseState: "fresh",
      freshness: {
        identity: {
          state: "fresh",
          observedAt: iso(player.identityAt),
          staleAt: staleAt(player.identityAt, 60),
        },
        rank: rank
          ? {
              state: "fresh",
              observedAt: iso(rank.observedAt),
              staleAt: staleAt(rank.observedAt, 15),
            }
          : { state: "unavailable" },
        mastery: mastery
          ? {
              state: "fresh",
              observedAt: iso(mastery.observedAt),
              staleAt: staleAt(mastery.observedAt, 60),
            }
          : { state: "unavailable" },
        matches: latestMatch
          ? {
              state: "fresh",
              observedAt: iso(latestMatch.observedAt),
              staleAt: staleAt(latestMatch.observedAt, 15),
            }
          : { state: "unavailable" },
        aggregates: { state: "unavailable" },
      },
      generatedAt: iso(generatedAt),
      limitations: [
        "Local development data; Ranked Solo/Duo queue 420 only.",
        "Freshness states describe stored observations, not Riot API availability.",
      ],
    };
  }

  async function listPlayerMatches(input: {
    playerId: string;
    cursor?: string;
    count: number;
  }): Promise<PlayerMatchList | null> {
    const [account] = await db
      .select({ id: riotAccounts.id })
      .from(riotAccounts)
      .where(
        and(
          eq(riotAccounts.publicId, input.playerId),
          eq(riotAccounts.lifecycleState, "active"),
        ),
      )
      .limit(1);
    if (!account) return null;
    const cursor = matchCursor(input.cursor);
    const conditions: SQL[] = [
      eq(normalizedMatchParticipants.riotAccountId, account.id),
    ];
    if (cursor) conditions.push(lt(normalizedMatches.gameStartedAt, cursor));
    const rows = await db
      .select({
        matchId: normalizedMatches.publicId,
        platform: normalizedMatches.platform,
        queueId: normalizedMatches.queueId,
        gameVersion: normalizedMatches.gameVersion,
        dataDragonVersion: normalizedMatches.dataDragonVersion,
        startedAt: normalizedMatches.gameStartedAt,
        durationSeconds: normalizedMatches.durationSeconds,
        championId: normalizedMatchParticipants.championId,
        role: normalizedMatchParticipants.role,
        win: normalizedMatchParticipants.win,
        kills: normalizedMatchParticipants.kills,
        deaths: normalizedMatchParticipants.deaths,
        assists: normalizedMatchParticipants.assists,
        creepScore: normalizedMatchParticipants.creepScore,
        itemIds: normalizedMatchParticipants.itemIds,
      })
      .from(normalizedMatchParticipants)
      .innerJoin(
        normalizedMatches,
        eq(normalizedMatches.id, normalizedMatchParticipants.matchId),
      )
      .where(and(...conditions))
      .orderBy(desc(normalizedMatches.gameStartedAt))
      .limit(input.count + 1);
    const hasMore = rows.length > input.count;
    const visible = rows.slice(0, input.count);
    return {
      playerId: input.playerId,
      items: visible.map((row) => ({
        matchId: row.matchId,
        platform: row.platform,
        queueId: 420,
        gameVersion: row.gameVersion,
        dataDragonVersion: row.dataDragonVersion ?? undefined,
        startedAt: iso(row.startedAt),
        durationSeconds: row.durationSeconds,
        championId: row.championId,
        role: row.role ?? "UNKNOWN",
        win: row.win,
        kills: row.kills,
        deaths: row.deaths,
        assists: row.assists,
        creepScore: row.creepScore,
        itemIds: row.itemIds.filter((itemId) => itemId > 0),
      })),
      nextCursor:
        hasMore && visible.at(-1) ? iso(visible.at(-1)!.startedAt) : undefined,
      responseState: "fresh",
      generatedAt: iso(new Date()),
      limitations: ["Ranked Solo/Duo queue 420 only."],
    };
  }

  async function getMatch(matchId: string): Promise<MatchDetail | null> {
    const [match] = await db
      .select()
      .from(normalizedMatches)
      .where(eq(normalizedMatches.publicId, matchId))
      .limit(1);
    if (!match) return null;
    const participants = await db
      .select({
        participantId: normalizedMatchParticipants.participantId,
        playerId: riotAccounts.publicId,
        teamId: normalizedMatchParticipants.teamId,
        championId: normalizedMatchParticipants.championId,
        role: normalizedMatchParticipants.role,
        win: normalizedMatchParticipants.win,
        kills: normalizedMatchParticipants.kills,
        deaths: normalizedMatchParticipants.deaths,
        assists: normalizedMatchParticipants.assists,
        creepScore: normalizedMatchParticipants.creepScore,
        goldEarned: normalizedMatchParticipants.goldEarned,
        visionScore: normalizedMatchParticipants.visionScore,
        damageToChampions: normalizedMatchParticipants.damageToChampions,
        itemIds: normalizedMatchParticipants.itemIds,
        perkIds: normalizedMatchParticipants.perkIds,
      })
      .from(normalizedMatchParticipants)
      .leftJoin(
        riotAccounts,
        eq(riotAccounts.id, normalizedMatchParticipants.riotAccountId),
      )
      .where(eq(normalizedMatchParticipants.matchId, match.id))
      .orderBy(normalizedMatchParticipants.participantId);
    const paths = await db
      .select()
      .from(normalizedItemPaths)
      .where(eq(normalizedItemPaths.matchId, match.id));
    const pathByParticipant = new Map(
      paths.map((path) => [path.participantId, path.purchases]),
    );
    return {
      matchId: match.publicId,
      platform: match.platform,
      queueId: 420,
      gameVersion: match.gameVersion,
      dataDragonVersion: match.dataDragonVersion ?? undefined,
      startedAt: iso(match.gameStartedAt),
      endedAt: iso(match.gameEndedAt),
      durationSeconds: match.durationSeconds,
      participants: participants.map((participant) => ({
        participantId: participant.participantId,
        playerId: participant.playerId ?? undefined,
        teamId: participant.teamId as 100 | 200,
        championId: participant.championId,
        role: participant.role ?? "UNKNOWN",
        win: participant.win,
        kills: participant.kills,
        deaths: participant.deaths,
        assists: participant.assists,
        creepScore: participant.creepScore,
        goldEarned: participant.goldEarned,
        visionScore: participant.visionScore,
        damageToChampions: participant.damageToChampions,
        itemIds: participant.itemIds.filter((itemId) => itemId > 0),
        perkIds: participant.perkIds,
        purchasePath: pathByParticipant.get(participant.participantId) ?? [],
      })),
      findings: [],
      generatedAt: iso(new Date()),
      limitations: [
        "Public deterministic findings are not generated until reviewed rules are enabled.",
      ],
    };
  }

  async function getChampionRole(input: {
    championId: number;
    role: PublicRole;
  }): Promise<ChampionRoleStatistics | null> {
    const [row] = await db
      .select()
      .from(championRoleAggregates)
      .where(
        and(
          eq(championRoleAggregates.championId, input.championId),
          eq(championRoleAggregates.role, input.role),
        ),
      )
      .orderBy(desc(championRoleAggregates.generatedAt))
      .limit(1);
    const kda = row?.metrics.averageKda;
    const cs = row?.metrics.averageCreepScorePerMinute;
    const gold = row?.metrics.averageGoldPerMinute;
    if (!row || !kda || !cs || !gold) return null;
    const limitations = [
      "Observational aggregate; it does not establish causality.",
    ];
    const envelope = (metric: StoredAggregateMetric) =>
      metricEnvelope({
        metric,
        championId: row.championId,
        role: row.role,
        rankBand: row.rankBand,
        patchRange: row.patchRange,
        platform: row.platform,
        generatedAt: row.generatedAt,
        limitations,
      });
    return {
      championId: row.championId,
      role: row.role,
      matches: row.sampleSize,
      winRate: envelope({
        value: row.sampleSize === 0 ? 0 : row.wins / row.sampleSize,
        sampleSize: row.sampleSize,
        confidence:
          row.sampleSize === 0 ? 0 : Math.min(1, row.sampleSize / 500),
        methodologyVersion: row.methodologyVersion,
      }),
      averageKda: envelope(kda),
      averageCreepScorePerMinute: envelope(cs),
      averageGoldPerMinute: envelope(gold),
      responseState: row.sampleSize < 40 ? "insufficient_sample" : "fresh",
    };
  }

  async function getMatchup(input: {
    championId: number;
    opponentChampionId: number;
    role: PublicRole;
  }): Promise<MatchupAggregate | null> {
    const [row] = await db
      .select()
      .from(matchupAggregates)
      .where(
        and(
          eq(matchupAggregates.championId, input.championId),
          eq(matchupAggregates.opponentChampionId, input.opponentChampionId),
          eq(matchupAggregates.role, input.role),
        ),
      )
      .orderBy(desc(matchupAggregates.generatedAt))
      .limit(1);
    if (!row) return null;
    const limitations = [
      "Observed paths are descriptive and may reflect game-state selection effects.",
      "Per-path outcome counts are withheld until stratified aggregation is available.",
    ];
    return {
      championId: row.championId,
      opponentChampionId: row.opponentChampionId,
      role: row.role,
      winRate: metricEnvelope({
        metric: {
          value: row.sampleSize === 0 ? 0 : row.wins / row.sampleSize,
          sampleSize: row.sampleSize,
          confidence:
            row.sampleSize === 0 ? 0 : Math.min(1, row.sampleSize / 500),
          methodologyVersion: row.methodologyVersion,
        },
        championId: row.championId,
        role: row.role,
        rankBand: row.rankBand,
        patchRange: row.patchRange,
        platform: row.platform,
        generatedAt: row.generatedAt,
        limitations,
      }),
      buildPaths: [],
      runePages: [],
      responseState: row.sampleSize < 40 ? "insufficient_sample" : "fresh",
    };
  }

  async function listSpecialists(input: {
    championId?: number;
    role?: PublicRole;
    platform?: Platform;
    count: number;
  }): Promise<SpecialistBoard> {
    const conditions: SQL[] = [];
    if (input.championId !== undefined) {
      conditions.push(eq(specialistProjections.championId, input.championId));
    }
    if (input.role !== undefined) {
      conditions.push(eq(specialistProjections.role, input.role));
    }
    if (input.platform !== undefined) {
      conditions.push(eq(specialistProjections.platform, input.platform));
    }
    const rows = await db
      .select({
        playerId: riotAccounts.publicId,
        gameName: riotAccounts.currentGameName,
        tagLine: riotAccounts.currentTagLine,
        platform: specialistProjections.platform,
        championId: specialistProjections.championId,
        role: specialistProjections.role,
        category: specialistProjections.category,
        score: specialistProjections.scoreBasisPoints,
        confidence: specialistProjections.confidenceBasisPoints,
        sampleSize: specialistProjections.sampleSize,
        scoreVersion: specialistProjections.scoreVersion,
        methodologyVersion: specialistProjections.methodologyVersion,
        generatedAt: specialistProjections.generatedAt,
      })
      .from(specialistProjections)
      .innerJoin(
        riotAccounts,
        eq(riotAccounts.id, specialistProjections.riotAccountId),
      )
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(specialistProjections.scoreBasisPoints))
      .limit(input.count);
    return {
      items: rows.map((row) => ({
        playerId: row.playerId,
        platform: row.platform,
        currentRiotId: { gameName: row.gameName, tagLine: row.tagLine },
        championId: row.championId,
        role: row.role,
        category: row.category as
          | "pure_otp"
          | "otp"
          | "champion_main"
          | "verified_specialist"
          | "inactive",
        specialistScore: row.score / 100,
        confidence: row.confidence / 10_000,
        sampleSize: row.sampleSize,
        scoreVersion: row.scoreVersion,
        methodologyVersion: row.methodologyVersion,
        generatedAt: iso(row.generatedAt),
        limitations: [
          "Specialist Score measures observable specialization, not MMR or general skill.",
        ],
      })),
      generatedAt: iso(new Date()),
      limitations: [
        "Boards compare observable specialization and do not measure regional strength.",
      ],
    };
  }

  async function getSpecialist(
    playerId: string,
  ): Promise<SpecialistProfile | null> {
    const board = await listSpecialists({ count: 100 });
    const specialist = board.items.find((item) => item.playerId === playerId);
    if (!specialist) return null;
    const championStatistics = await getChampionRole({
      championId: specialist.championId,
      role: specialist.role,
    });
    const matches = await listPlayerMatches({ playerId, count: 20 });
    if (!championStatistics || !matches) return null;
    return {
      specialist,
      championStatistics,
      recentMatches: matches.items,
    };
  }

  async function getRefreshStatus(
    statusId: string,
  ): Promise<RefreshJobStatus | null> {
    const [job] = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.publicId, statusId))
      .limit(1);
    if (!job) return null;
    const state =
      job.status === "dead_lettered" || job.status === "cancelled"
        ? "failed"
        : job.status;
    return {
      statusId: job.publicId,
      state,
      submittedAt: iso(job.queuedAt),
      updatedAt: iso(job.updatedAt),
      resourceId:
        job.status === "succeeded" && job.subjectRef?.startsWith("ply_")
          ? job.subjectRef
          : undefined,
      retryAfterSeconds:
        job.status === "queued" || job.status === "running" ? 2 : undefined,
      error:
        state === "failed"
          ? {
              code: job.safeErrorCode ?? "refresh_failed",
              messageKey: "errors.refreshFailed",
            }
          : undefined,
    };
  }

  async function getPlayerRiotId(playerId: string) {
    const [record] = await db
      .select({
        platform: riotPlatformAccounts.platform,
        gameName: riotAccounts.currentGameName,
        tagLine: riotAccounts.currentTagLine,
      })
      .from(riotAccounts)
      .innerJoin(
        riotPlatformAccounts,
        eq(riotPlatformAccounts.riotAccountId, riotAccounts.id),
      )
      .where(
        and(
          eq(riotAccounts.publicId, playerId),
          eq(riotAccounts.lifecycleState, "active"),
        ),
      )
      .orderBy(desc(riotPlatformAccounts.lastResolvedAt))
      .limit(1);
    return record ?? null;
  }

  return {
    getPlayer,
    listPlayerMatches,
    getMatch,
    getChampionRole,
    getMatchup,
    listSpecialists,
    getSpecialist,
    getRefreshStatus,
    getPlayerRiotId,
  };
}
