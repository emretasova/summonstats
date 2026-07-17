import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import {
  PERFORMANCE_SCORE_METHOD_VERSION,
  WEEKLY_SUMMARY_METHOD_VERSION,
  type PerformanceScoreComputed,
  type WeeklySummary as AnalysisWeeklySummary,
} from "@summonstats/analysis";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import type { SummonStatsDatabase } from "./client";
import {
  createPersonalAnalysisRepository,
  PersonalAnalysisOwnershipRequiredError,
} from "./personal-analysis-repository";
import {
  applicationUsers,
  benchmarkSnapshots,
  riotAccounts,
  userRiotAccountLinks,
} from "./schema";

const openClients: PGlite[] = [];
const now = new Date("2026-07-16T10:00:00.000Z");

async function setup() {
  const client = new PGlite();
  openClients.push(client);
  const db = drizzle({ client });
  await migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  const [user] = await db
    .insert(applicationUsers)
    .values({
      publicId: "usr_analysisowner123",
      email: "analysis@example.com",
      emailVerified: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  const [riot] = await db
    .insert(riotAccounts)
    .values({
      publicId: "ply_analysisplayer123",
      puuidCiphertext: "fixture-ciphertext",
      puuidLookupHash: "a".repeat(64),
      puuidKeyVersion: 1,
      currentGameName: "Analysis Player",
      currentTagLine: "M5TEST",
      identityRefreshedAt: now,
      discoveredAt: now,
      updatedAt: now,
    })
    .returning();
  if (!user || !riot) throw new Error("fixture insert failed");
  return {
    db,
    user,
    riot,
    repository: createPersonalAnalysisRepository(
      db as unknown as SummonStatsDatabase,
    ),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

function computedScore(): PerformanceScoreComputed {
  const categories = [
    "lane_execution",
    "resource_efficiency",
    "combat_impact",
    "map_objective_impact",
  ] as const;
  return {
    status: "computed",
    visibility: "private",
    score: 68.25,
    confidenceNumeric: 0.82,
    confidence: "high",
    availableWeight: 0.8,
    categoryScores: categories.map((category, index) => ({
      category,
      score: 65 + index,
      baseWeight: [0.2, 0.2, 0.25, 0.15][index]!,
      appliedWeight: [0.25, 0.25, 0.3125, 0.1875][index]!,
      evidenceCount: 2,
      evidenceIds: [`fact-${index}-1`, `fact-${index}-2`],
      confidenceNumeric: 0.82,
      minimumEffectiveSample: 800,
    })),
    sourceWindowMatches: 20,
    methodologyVersion: PERFORMANCE_SCORE_METHOD_VERSION,
    generatedAt: now.toISOString(),
    limitations: ["Private experimental score."],
  };
}

function weeklySummary(): AnalysisWeeklySummary {
  return {
    status: "generated",
    periodStart: "2026-07-09T00:00:00.000Z",
    periodEnd: "2026-07-16T00:00:00.000Z",
    coveredMatches: 4,
    overallTrend: {
      status: "computed",
      direction: "improving",
      slopePerMatch: 1.5,
      mean: 65,
      first: 62,
      last: 68,
      sampleCount: 4,
      methodologyVersion: "score-trend-v1.0.0",
    },
    patternCount: 1,
    findingCount: 1,
    methodologyVersion: WEEKLY_SUMMARY_METHOD_VERSION,
    generatedAt: now.toISOString(),
    limitations: ["Deterministic summary."],
  };
}

describe("personal analysis repository", () => {
  it("requires verified active ownership for all private analysis", async () => {
    const { repository, user } = await setup();
    await expect(repository.listForOwner(user.id)).resolves.toEqual({
      availability: "requires_verified_riot_ownership",
      items: [],
    });
    await expect(
      repository.createGoal(user.id, {
        playerId: "ply_analysisplayer123",
        category: "resource_efficiency",
        direction: "at_least",
        targetValue: 70,
        windowMatches: 20,
        minimumSnapshots: 4,
        sourceFindingIds: [],
      }),
    ).rejects.toBeInstanceOf(PersonalAnalysisOwnershipRequiredError);
  });

  it("publishes an idempotent private report, score, summary, and owner goal", async () => {
    const { db, repository, user, riot } = await setup();
    await db.insert(userRiotAccountLinks).values({
      userId: user.id,
      riotAccountId: riot.id,
      relationship: "owned",
      evidenceType: "rso",
      evidenceReference: "rso-test-evidence",
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const input = {
      ownerId: user.publicId,
      playerId: riot.publicId,
      sourceWindowHash: "b".repeat(64),
      sourceWatermark: "match-window-20:v1",
      analysisVersion: "personal-analysis-v1",
      windowMatches: 20 as const,
      findings: [
        {
          findingId: "source-finding-1",
          matchId: "mat_analysis123456",
          ruleId: "economy.cs-rate",
          ruleVersion: "1.0.0",
          category: "resource_efficiency" as const,
          severity: "positive" as const,
          confidenceNumeric: 0.82,
          occurredAt: now.toISOString(),
          evidence: [
            {
              factId: "fact-cs-rate-1",
              labelKey: "analysis.csPerMinute",
              value: 8.2,
              unit: "cs/min",
              reliability: "reliable" as const,
            },
          ],
          sampleSize: 800,
          percentile: 72,
          limitations: ["Observational comparison."],
          benchmarkVersion: "benchmark-v1",
        },
      ],
      score: computedScore(),
      weeklySummary: weeklySummary(),
    };
    const first = await repository.publishAnalysis(input, now);
    const replay = await repository.publishAnalysis(input, now);
    expect(replay).toEqual(first);

    const dashboard = await repository.listForOwner(user.id);
    expect(dashboard.availability).toBe("ready");
    expect(dashboard.items[0]).toMatchObject({
      playerId: riot.publicId,
      reportCount: 1,
      latestScore: {
        state: "computed",
        score: 68.25,
        visibility: "private",
      },
      recentFindings: [
        {
          ruleId: "economy.cs-rate",
          evidence: [{ factId: "fact-cs-rate-1" }],
        },
      ],
      weeklySummaries: [{ coveredMatches: 4 }],
    });

    const goal = await repository.createGoal(user.id, {
      playerId: riot.publicId,
      category: "resource_efficiency",
      direction: "at_least",
      targetValue: 65,
      windowMatches: 20,
      minimumSnapshots: 4,
      sourceFindingIds: [],
    });
    expect(goal).toMatchObject({ status: "active", targetValue: 65 });
    await expect(
      repository.updateGoal(user.id, goal.goalId, { status: "paused" }),
    ).resolves.toMatchObject({ status: "paused" });
    await repository.updateGoal(user.id, goal.goalId, { status: "active" });
    for (const suffix of ["c", "d", "e"]) {
      await repository.publishAnalysis({
        ...input,
        sourceWindowHash: suffix.repeat(64),
        sourceWatermark: `match-window-20:${suffix}`,
        weeklySummary: undefined,
      });
    }
    await expect(repository.listForOwner(user.id)).resolves.toMatchObject({
      items: [
        {
          goals: [
            {
              goalId: goal.goalId,
              status: "achieved",
              currentValue: 66,
            },
          ],
        },
      ],
    });
  });

  it("publishes only benchmark projections that meet the hard sample gate", async () => {
    const { db, repository } = await setup();
    const benchmark = {
      metricKey: "cs_per_minute",
      cohort: {
        championId: 103,
        role: "MIDDLE" as const,
        rankBands: ["EMERALD"],
        patches: ["26.14"],
        durationBucket: "25-30",
        regionScope: "EUROPE",
        fallbackLevel: 0 as const,
      },
      distribution: {
        p05: 4,
        p25: 6,
        p50: 7,
        p75: 8,
        p95: 10,
        minimum: 2,
        maximum: 13,
      },
      sampleSize: 800,
      effectiveSampleSize: 700,
      benchmarkVersion: "benchmark-v1",
      methodologyVersion: "benchmark-percentile-v1.0.0",
      sourceWatermark: "normalized:26.14:800",
      generatedAt: now,
    };
    await expect(
      repository.publishBenchmark({ ...benchmark, effectiveSampleSize: 499 }),
    ).rejects.toThrow(/500 effective samples/);
    await repository.publishBenchmark(benchmark);
    await repository.publishBenchmark(benchmark);
    await expect(db.select().from(benchmarkSnapshots)).resolves.toHaveLength(1);
  });
});
