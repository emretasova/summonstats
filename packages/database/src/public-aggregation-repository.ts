import { createHash } from "node:crypto";

import {
  activityComponent,
  calculateSpecialistScore,
  depthComponent,
} from "@summonstats/otp-ranking";
import { and, desc, eq } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  championRoleAggregates,
  matchupAggregates,
  normalizedItemPaths,
  normalizedMatches,
  normalizedMatchParticipants,
  rankSnapshots,
  riotPlatformAccounts,
  specialistProjections,
  type StoredAggregateMetric,
} from "./schema";

export const PUBLIC_AGGREGATION_VERSION = "public-aggregation-v1.0.0";
export const SPECIALIST_SCORE_VERSION = "specialist-score-v1.0.0";

type Role = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";

interface ParticipantFact {
  matchId: string;
  matchPublicId: string;
  platform: (typeof normalizedMatches.$inferSelect)["platform"];
  gameVersion: string;
  startedAt: Date;
  durationSeconds: number;
  participantId: number;
  riotAccountId: string | null;
  teamId: number;
  championId: number;
  role: Role;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  creepScore: number;
  goldEarned: number;
  perkIds: number[];
  purchases: Array<{ timestampMs: number; itemId: number }>;
}

function hash(values: string[]) {
  return createHash("sha256")
    .update(JSON.stringify([...values].sort()))
    .digest("hex");
}

function average(values: number[]) {
  return values.length === 0
    ? 0
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function metric(value: number, sampleSize: number): StoredAggregateMetric {
  return {
    value,
    sampleSize,
    confidence: sampleSize === 0 ? 0 : Math.min(1, sampleSize / 500),
    methodologyVersion: PUBLIC_AGGREGATION_VERSION,
  };
}

function uniqueArrays<T>(values: T[][], limit: number): T[][] {
  const seen = new Set<string>();
  const result: T[][] = [];
  for (const value of values) {
    const key = JSON.stringify(value);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
    if (result.length === limit) break;
  }
  return result;
}

export function createPublicAggregationRepository(db: SummonStatsDatabase) {
  async function participantFacts(): Promise<ParticipantFact[]> {
    const rows = await db
      .select({
        matchId: normalizedMatches.id,
        matchPublicId: normalizedMatches.publicId,
        platform: normalizedMatches.platform,
        gameVersion: normalizedMatches.gameVersion,
        startedAt: normalizedMatches.gameStartedAt,
        durationSeconds: normalizedMatches.durationSeconds,
        participantId: normalizedMatchParticipants.participantId,
        riotAccountId: normalizedMatchParticipants.riotAccountId,
        teamId: normalizedMatchParticipants.teamId,
        championId: normalizedMatchParticipants.championId,
        role: normalizedMatchParticipants.role,
        win: normalizedMatchParticipants.win,
        kills: normalizedMatchParticipants.kills,
        deaths: normalizedMatchParticipants.deaths,
        assists: normalizedMatchParticipants.assists,
        creepScore: normalizedMatchParticipants.creepScore,
        goldEarned: normalizedMatchParticipants.goldEarned,
        perkIds: normalizedMatchParticipants.perkIds,
        purchases: normalizedItemPaths.purchases,
      })
      .from(normalizedMatchParticipants)
      .innerJoin(
        normalizedMatches,
        eq(normalizedMatches.id, normalizedMatchParticipants.matchId),
      )
      .leftJoin(
        normalizedItemPaths,
        and(
          eq(normalizedItemPaths.matchId, normalizedMatchParticipants.matchId),
          eq(
            normalizedItemPaths.participantId,
            normalizedMatchParticipants.participantId,
          ),
        ),
      );
    return rows.flatMap((row) =>
      row.role
        ? [
            {
              ...row,
              role: row.role,
              purchases: row.purchases ?? [],
            },
          ]
        : [],
    );
  }

  return {
    async rebuild(now = new Date()) {
      const facts = await participantFacts();
      const championGroups = new Map<string, ParticipantFact[]>();
      for (const fact of facts) {
        const key = JSON.stringify([
          fact.platform,
          fact.gameVersion,
          fact.championId,
          fact.role,
        ]);
        const group = championGroups.get(key) ?? [];
        group.push(fact);
        championGroups.set(key, group);
      }
      for (const group of championGroups.values()) {
        const first = group[0]!;
        const sampleSize = group.length;
        const wins = group.filter((fact) => fact.win).length;
        const metrics = {
          averageKda: metric(
            average(
              group.map(
                (fact) =>
                  (fact.kills + fact.assists) / Math.max(1, fact.deaths),
              ),
            ),
            sampleSize,
          ),
          averageCreepScorePerMinute: metric(
            average(
              group.map(
                (fact) => fact.creepScore / (fact.durationSeconds / 60),
              ),
            ),
            sampleSize,
          ),
          averageGoldPerMinute: metric(
            average(
              group.map(
                (fact) => fact.goldEarned / (fact.durationSeconds / 60),
              ),
            ),
            sampleSize,
          ),
        } satisfies Record<string, StoredAggregateMetric>;
        await db
          .insert(championRoleAggregates)
          .values({
            championId: first.championId,
            role: first.role,
            platform: first.platform,
            patchRange: first.gameVersion,
            rankBand: "LOCAL_OBSERVED",
            sampleSize,
            wins,
            metrics,
            methodologyVersion: PUBLIC_AGGREGATION_VERSION,
            sourceWatermark: hash(group.map((fact) => fact.matchPublicId)),
            generatedAt: now,
          })
          .onConflictDoUpdate({
            target: [
              championRoleAggregates.championId,
              championRoleAggregates.role,
              championRoleAggregates.platform,
              championRoleAggregates.patchRange,
              championRoleAggregates.rankBand,
              championRoleAggregates.methodologyVersion,
            ],
            set: {
              sampleSize,
              wins,
              metrics,
              sourceWatermark: hash(group.map((fact) => fact.matchPublicId)),
              generatedAt: now,
            },
          });
      }

      const matchupGroups = new Map<
        string,
        Array<{ subject: ParticipantFact; opponent: ParticipantFact }>
      >();
      const byMatch = new Map<string, ParticipantFact[]>();
      for (const fact of facts) {
        const match = byMatch.get(fact.matchId) ?? [];
        match.push(fact);
        byMatch.set(fact.matchId, match);
      }
      for (const match of byMatch.values()) {
        for (const subject of match) {
          const opponent = match.find(
            (candidate) =>
              candidate.teamId !== subject.teamId &&
              candidate.role === subject.role,
          );
          if (!opponent || opponent.championId === subject.championId) continue;
          const key = JSON.stringify([
            subject.platform,
            subject.gameVersion,
            subject.championId,
            opponent.championId,
            subject.role,
          ]);
          const group = matchupGroups.get(key) ?? [];
          group.push({ subject, opponent });
          matchupGroups.set(key, group);
        }
      }
      for (const group of matchupGroups.values()) {
        const first = group[0]!;
        const sampleSize = group.length;
        const wins = group.filter(({ subject }) => subject.win).length;
        const buildPaths = uniqueArrays(
          group
            .map(({ subject }) => subject.purchases)
            .filter((path) => path.length),
          100,
        );
        const runePages = uniqueArrays(
          group
            .map(({ subject }) => subject.perkIds)
            .filter((page) => page.length),
          100,
        );
        const watermark = hash(
          group.map(({ subject }) => subject.matchPublicId),
        );
        await db
          .insert(matchupAggregates)
          .values({
            championId: first.subject.championId,
            opponentChampionId: first.opponent.championId,
            role: first.subject.role,
            platform: first.subject.platform,
            patchRange: first.subject.gameVersion,
            rankBand: "LOCAL_OBSERVED",
            sampleSize,
            wins,
            buildPaths,
            runePages,
            methodologyVersion: PUBLIC_AGGREGATION_VERSION,
            sourceWatermark: watermark,
            generatedAt: now,
          })
          .onConflictDoUpdate({
            target: [
              matchupAggregates.championId,
              matchupAggregates.opponentChampionId,
              matchupAggregates.role,
              matchupAggregates.platform,
              matchupAggregates.patchRange,
              matchupAggregates.rankBand,
              matchupAggregates.methodologyVersion,
            ],
            set: {
              sampleSize,
              wins,
              buildPaths,
              runePages,
              sourceWatermark: watermark,
              generatedAt: now,
            },
          });
      }

      const rankRows = await db
        .select({
          riotAccountId: riotPlatformAccounts.riotAccountId,
          platform: riotPlatformAccounts.platform,
          tier: rankSnapshots.tier,
          observedAt: rankSnapshots.observedAt,
        })
        .from(rankSnapshots)
        .innerJoin(
          riotPlatformAccounts,
          eq(riotPlatformAccounts.id, rankSnapshots.platformAccountId),
        )
        .orderBy(desc(rankSnapshots.observedAt));
      const highRank = new Set<string>();
      const seenRank = new Set<string>();
      for (const row of rankRows) {
        const key = `${row.riotAccountId}:${row.platform}`;
        if (seenRank.has(key)) continue;
        seenRank.add(key);
        if (["MASTER", "GRANDMASTER", "CHALLENGER"].includes(row.tier)) {
          highRank.add(key);
        }
      }
      const cutoff60 = now.getTime() - 60 * 86_400_000;
      const recentFacts = facts.filter(
        (fact) => fact.riotAccountId && fact.startedAt.getTime() >= cutoff60,
      );
      const byAccount = new Map<string, ParticipantFact[]>();
      for (const fact of recentFacts) {
        const key = `${fact.riotAccountId!}:${fact.platform}`;
        const group = byAccount.get(key) ?? [];
        group.push(fact);
        byAccount.set(key, group);
      }
      const candidates: Array<{
        accountId: string;
        platform: ParticipantFact["platform"];
        championId: number;
        role: Role;
        games: number;
        wins: number;
        total: number;
        roleConsistency: number;
        activity: number;
        adjustedRate: number;
        sourceWatermark: string;
      }> = [];
      for (const [accountKey, accountFacts] of byAccount) {
        if (!highRank.has(accountKey) || accountFacts.length < 40) continue;
        const championGroupsForAccount = new Map<string, ParticipantFact[]>();
        for (const fact of accountFacts) {
          const key = `${fact.championId}:${fact.role}`;
          const group = championGroupsForAccount.get(key) ?? [];
          group.push(fact);
          championGroupsForAccount.set(key, group);
        }
        for (const group of championGroupsForAccount.values()) {
          const first = group[0]!;
          const share = group.length / accountFacts.length;
          const recent30 = accountFacts.filter(
            (fact) =>
              fact.startedAt.getTime() >= now.getTime() - 30 * 86_400_000,
          ).length;
          if (group.length < 25 || share < 0.6 || recent30 < 5) continue;
          const championGames = accountFacts.filter(
            (fact) => fact.championId === first.championId,
          ).length;
          const latest = Math.max(
            ...accountFacts.map((fact) => fact.startedAt.getTime()),
          );
          candidates.push({
            accountId: first.riotAccountId!,
            platform: first.platform,
            championId: first.championId,
            role: first.role,
            games: group.length,
            wins: group.filter((fact) => fact.win).length,
            total: accountFacts.length,
            roleConsistency: group.length / championGames,
            activity: activityComponent(
              recent30,
              Math.max(0, (now.getTime() - latest) / 86_400_000),
            ),
            adjustedRate: 0,
            sourceWatermark: hash(
              accountFacts.map((fact) => fact.matchPublicId),
            ),
          });
        }
      }
      const cohorts = new Map<string, typeof candidates>();
      for (const candidate of candidates) {
        const key = `${candidate.platform}:${candidate.championId}:${candidate.role}`;
        const cohort = cohorts.get(key) ?? [];
        cohort.push(candidate);
        cohorts.set(key, cohort);
      }
      await db
        .delete(specialistProjections)
        .where(
          eq(specialistProjections.scoreVersion, SPECIALIST_SCORE_VERSION),
        );
      for (const cohort of cohorts.values()) {
        const cohortGames = cohort.reduce((sum, item) => sum + item.games, 0);
        const cohortWins = cohort.reduce((sum, item) => sum + item.wins, 0);
        const priorMean = cohortGames === 0 ? 0.5 : cohortWins / cohortGames;
        for (const candidate of cohort) {
          candidate.adjustedRate =
            (candidate.wins + 20 * priorMean) / (candidate.games + 20);
        }
        for (const candidate of cohort) {
          const percentile =
            cohort.filter((item) => item.adjustedRate <= candidate.adjustedRate)
              .length / cohort.length;
          const playRate = candidate.games / candidate.total;
          const score = calculateSpecialistScore({
            playRate,
            adjustedWinRatePercentile: percentile,
            depth: depthComponent(candidate.games),
            roleConsistency: candidate.roleConsistency,
            activity: candidate.activity,
          });
          const confidence = average([
            Math.min(1, candidate.games / 100),
            candidate.roleConsistency,
            candidate.activity,
            Math.min(1, cohort.length / 20),
          ]);
          await db.insert(specialistProjections).values({
            riotAccountId: candidate.accountId,
            platform: candidate.platform,
            championId: candidate.championId,
            role: candidate.role,
            category: playRate >= 0.8 ? "pure_otp" : "otp",
            scoreBasisPoints: Math.round(score * 100),
            confidenceBasisPoints: Math.round(confidence * 10_000),
            sampleSize: candidate.games,
            scoreVersion: SPECIALIST_SCORE_VERSION,
            methodologyVersion: PUBLIC_AGGREGATION_VERSION,
            sourceWatermark: candidate.sourceWatermark,
            generatedAt: now,
          });
        }
      }
      return {
        championRoleCohorts: championGroups.size,
        matchupCohorts: matchupGroups.size,
        specialistCandidates: candidates.length,
        methodologyVersion: PUBLIC_AGGREGATION_VERSION,
      };
    },
  };
}
