import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import {
  InMemoryExplanationBudgetLedger,
  InMemoryExplanationCache,
  createCoachingExplanationEngine,
} from "@summonstats/ai";
import {
  PERFORMANCE_SCORE_METHOD_VERSION,
  type PerformanceScoreComputed,
} from "@summonstats/analysis";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import {
  AiExplanationLeaseLostError,
  AiExplanationOwnershipRequiredError,
  AiExplanationSourceNotFoundError,
  createAiExplanationRepository,
} from "./ai-explanation-repository";
import type { SummonStatsDatabase } from "./client";
import { createPersonalAnalysisRepository } from "./personal-analysis-repository";
import {
  aiExplanations,
  applicationUsers,
  jobRuns,
  riotAccounts,
  userRiotAccountLinks,
} from "./schema";

const openClients: PGlite[] = [];
const now = new Date("2026-07-16T12:00:00.000Z");

async function setup() {
  const client = new PGlite();
  openClients.push(client);
  const raw = drizzle({ client });
  await migrate(raw, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  const [user] = await raw
    .insert(applicationUsers)
    .values({
      publicId: "usr_aiowner000001",
      email: "ai-owner@example.com",
      emailVerified: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  const [riot] = await raw
    .insert(riotAccounts)
    .values({
      publicId: "ply_aiplayer000001",
      puuidCiphertext: "never-enters-ai",
      puuidLookupHash: "a".repeat(64),
      puuidKeyVersion: 1,
      currentGameName: "Private Owner",
      currentTagLine: "AITEST",
      identityRefreshedAt: now,
      discoveredAt: now,
      updatedAt: now,
    })
    .returning();
  if (!user || !riot) throw new Error("fixture insert failed");
  const db = raw as unknown as SummonStatsDatabase;
  return {
    raw,
    user,
    riot,
    personal: createPersonalAnalysisRepository(db),
    explanations: createAiExplanationRepository(db),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

function score(): PerformanceScoreComputed {
  const categories = [
    "lane_execution",
    "resource_efficiency",
    "combat_impact",
    "vision_information",
  ] as const;
  return {
    status: "computed",
    visibility: "private",
    score: 70,
    confidenceNumeric: 0.8,
    confidence: "high",
    availableWeight: 0.8,
    categoryScores: categories.map((category, index) => ({
      category,
      score: 68 + index,
      baseWeight: 0.2,
      appliedWeight: 0.25,
      evidenceCount: 1,
      evidenceIds: [`fact-${index}`],
      confidenceNumeric: 0.8,
      minimumEffectiveSample: 700,
    })),
    sourceWindowMatches: 20,
    methodologyVersion: PERFORMANCE_SCORE_METHOD_VERSION,
    generatedAt: now.toISOString(),
    limitations: ["Private experimental score."],
  };
}

async function publishSource(
  fixture: Awaited<ReturnType<typeof setup>>,
  confidence = 0.84,
) {
  await fixture.raw.insert(userRiotAccountLinks).values({
    userId: fixture.user.id,
    riotAccountId: fixture.riot.id,
    relationship: "owned",
    evidenceType: "rso",
    evidenceReference: "rso-approved-fixture",
    verifiedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  const publication = await fixture.personal.publishAnalysis(
    {
      ownerId: fixture.user.publicId,
      playerId: fixture.riot.publicId,
      sourceWindowHash: "b".repeat(64),
      sourceWatermark: "normalized-window-v1",
      analysisVersion: "personal-analysis-v1",
      windowMatches: 20,
      findings: [
        {
          findingId: "source-ai-finding",
          matchId: "mat_aifixture00001",
          ruleId: "postgame.metric.focus.vision_rate",
          ruleVersion: "deterministic-metric-findings-v1.0.0",
          category: "vision_information",
          severity: "attention",
          confidenceNumeric: confidence,
          occurredAt: now.toISOString(),
          evidence: [
            {
              factId: "vision-rate",
              labelKey: "analysis.metric.vision_rate",
              value: 75,
              unit: "percent",
              reliability: "reliable",
            },
          ],
          sampleSize: 700,
          percentile: 18,
          suggestedActionKey: "analysis.action.review_vision",
          limitations: ["This observation is descriptive, not causal."],
          benchmarkVersion: "benchmark-v1",
        },
      ],
      score: score(),
    },
    now,
  );
  const dashboard = await fixture.personal.listForOwner(fixture.user.id);
  const findingId = dashboard.items[0]?.recentFindings[0]?.findingId;
  if (!findingId) throw new Error("finding fixture missing");
  return { reportId: publication.reportId, findingId };
}

function fallbackEngine() {
  return createCoachingExplanationEngine({
    cache: new InMemoryExplanationCache(),
    budgetLedger: new InMemoryExplanationBudgetLedger({
      maxCostPerRequestMicros: 1_000,
      maxSubjectDailyCostMicros: 2_000,
      maxGlobalMonthlyCostMicros: 10_000,
    }),
    providerPolicyVersion: "ai-provider-policy-v1.0.0",
    timeoutMs: 50,
    maxOutputTokens: 200,
    reservedCostMicros: 1_000,
    maxActualCostMicros: 1_000,
    providerCacheTtlMs: 60_000,
    fallbackCacheTtlMs: 60_000,
    now: () => new Date("2026-07-16T12:00:01.000Z"),
  });
}

describe("AI explanation repository", () => {
  it("requires an eligible owner report and confidence-filtered findings", async () => {
    const fixture = await setup();
    await expect(
      fixture.explanations.requestExplanation(fixture.user.id, {
        reportId: "rpt_missing0000001",
        findingIds: ["fnd_missing0000001"],
        locale: "en",
        detail: "standard",
        tone: "supportive",
      }),
    ).rejects.toBeInstanceOf(AiExplanationSourceNotFoundError);

    const source = await publishSource(fixture, 0.59);
    await expect(
      fixture.explanations.requestExplanation(fixture.user.id, {
        ...source,
        findingIds: [source.findingId],
        locale: "en",
        detail: "standard",
        tone: "supportive",
      }),
    ).rejects.toBeInstanceOf(AiExplanationSourceNotFoundError);

    await fixture.raw
      .update(userRiotAccountLinks)
      .set({ revokedAt: now })
      .where(eq(userRiotAccountLinks.userId, fixture.user.id));
    await expect(
      fixture.explanations.requestExplanation(fixture.user.id, {
        ...source,
        findingIds: [source.findingId],
        locale: "en",
        detail: "standard",
        tone: "supportive",
      }),
    ).rejects.toBeInstanceOf(AiExplanationOwnershipRequiredError);
  });

  it("deduplicates, leases, completes, and lists one private fallback", async () => {
    const fixture = await setup();
    const source = await publishSource(fixture);
    const request = {
      reportId: source.reportId,
      findingIds: [source.findingId],
      locale: "tr" as const,
      detail: "standard" as const,
      tone: "supportive" as const,
    };
    const first = await fixture.explanations.requestExplanation(
      fixture.user.id,
      request,
      now,
    );
    const duplicate = await fixture.explanations.requestExplanation(
      fixture.user.id,
      request,
      now,
    );
    expect(duplicate).toEqual({ ...first, reused: true });
    await expect(
      fixture.raw.select().from(aiExplanations),
    ).resolves.toHaveLength(1);
    await expect(fixture.raw.select().from(jobRuns)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          jobType: "ai.explanation.generate",
          subjectRef: first.explanationId,
        }),
      ]),
    );

    const claim = await fixture.explanations.claimExplanation(
      first.explanationId,
      now,
      60_000,
    );
    expect(claim).not.toBeNull();
    expect(JSON.stringify(claim)).not.toMatch(
      /ai-owner@example|never-enters-ai|Private Owner|AITEST|puuid/i,
    );
    await expect(
      fixture.explanations.claimExplanation(first.explanationId, now, 60_000),
    ).resolves.toBeNull();
    const outcome = await fallbackEngine()({
      subjectHash: claim!.subjectHash,
      request: claim!.request,
    });
    await fixture.explanations.completeExplanation(
      claim!.explanationId,
      claim!.leaseToken,
      outcome,
      new Date("2026-07-16T12:00:02.000Z"),
    );
    await expect(
      fixture.explanations.completeExplanation(
        claim!.explanationId,
        claim!.leaseToken,
        outcome,
        new Date("2026-07-16T12:00:03.000Z"),
      ),
    ).rejects.toBeInstanceOf(AiExplanationLeaseLostError);

    const dashboard = await fixture.personal.listForOwner(fixture.user.id);
    expect(dashboard.items[0]?.explanations).toEqual([
      expect.objectContaining({
        explanationId: first.explanationId,
        state: "fallback",
        mode: "fallback",
        locale: "tr",
        sourceFindingIds: [source.findingId],
        output: expect.objectContaining({ blocks: [expect.any(Object)] }),
      }),
    ]);
  });

  it("requeues once and fences an exhausted failed generation", async () => {
    const fixture = await setup();
    const source = await publishSource(fixture);
    const accepted = await fixture.explanations.requestExplanation(
      fixture.user.id,
      {
        reportId: source.reportId,
        findingIds: [source.findingId],
        locale: "en",
        detail: "concise",
        tone: "direct",
      },
      now,
    );
    const first = await fixture.explanations.claimExplanation(
      accepted.explanationId,
      now,
      60_000,
    );
    expect(first).not.toBeNull();
    await expect(
      fixture.explanations.failExplanation(
        first!.explanationId,
        first!.leaseToken,
        "generation_failed",
        new Date("2026-07-16T12:00:01.000Z"),
        30_000,
      ),
    ).resolves.toBe("queued");
    await expect(
      fixture.explanations.claimExplanation(
        accepted.explanationId,
        new Date("2026-07-16T12:00:20.000Z"),
      ),
    ).resolves.toBeNull();
    const second = await fixture.explanations.claimExplanation(
      accepted.explanationId,
      new Date("2026-07-16T12:00:31.000Z"),
    );
    await expect(
      fixture.explanations.failExplanation(
        second!.explanationId,
        second!.leaseToken,
        "generation_failed",
        new Date("2026-07-16T12:00:32.000Z"),
      ),
    ).resolves.toBe("failed");
    await expect(
      fixture.explanations.claimExplanation(
        accepted.explanationId,
        new Date("2026-07-16T12:05:00.000Z"),
      ),
    ).resolves.toBeNull();
  });
});
