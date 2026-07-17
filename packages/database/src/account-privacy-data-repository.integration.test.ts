import { resolve } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";

import {
  createAccountPrivacyDataRepository,
  type AccountExportSnapshot,
} from "./account-privacy-data-repository";
import type { SummonStatsDatabase } from "./client";
import type { AccountPrivacyJobClaim } from "./privacy-job-repository";
import {
  accountPrivacyRequests,
  aiExplanations,
  analysisReports,
  applicationDevices,
  applicationUsers,
  auditLogs,
  authSessions,
  authVerificationTokens,
  improvementGoals,
  jobRuns,
  performanceScoreSnapshots,
  riotAccounts,
  savedMatchups,
  structuredFindings,
  suppressionTombstones,
  userPreferences,
  userRiotAccountLinks,
  weeklySummaries,
} from "./schema";

const openClients: PGlite[] = [];
const now = new Date("2026-07-15T10:00:00.000Z");

async function createTestDatabase() {
  const client = new PGlite();
  openClients.push(client);
  const db = drizzle({ client });
  await migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  return {
    db,
    repository: createAccountPrivacyDataRepository(
      db as unknown as SummonStatsDatabase,
    ),
  };
}

afterEach(async () => {
  await Promise.all(openClients.splice(0).map((client) => client.close()));
});

function claim(
  userId: string,
  requestId: string,
  requestType: "export" | "delete",
): AccountPrivacyJobClaim {
  return {
    jobRunId: "00000000-0000-4000-8000-000000000001",
    userId,
    requestId,
    requestType,
    attempt: 1,
    maxAttempts: 5,
    leaseToken: "opaque-test-lease",
  };
}

async function insertPersonalAnalysisFixture(
  db: SummonStatsDatabase,
  userId: string,
  riotAccountId: string,
) {
  const [report] = await db
    .insert(analysisReports)
    .values({
      publicId: "rpt_privacy_fixture_01",
      userId,
      riotAccountId,
      status: "completed",
      windowMatches: 20,
      sourceWindowHash: "9".repeat(64),
      sourceWatermark: "normalized:privacy-fixture",
      analysisVersion: "personal-analysis-v1",
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  await db.insert(structuredFindings).values({
    publicId: "fnd_privacy_fixture_01",
    reportId: report!.id,
    matchId: "mat_privacy_fixture_01",
    ruleId: "economy.cs-rate",
    ruleVersion: "1.0.0",
    category: "resource_efficiency",
    severity: "positive",
    occurredAt: now,
    evidence: [
      {
        factId: "fact-privacy-1",
        labelKey: "analysis.csPerMinute",
        value: 8.2,
        unit: "cs/min",
        reliability: "reliable",
      },
    ],
    confidenceBasisPoints: 8_200,
    limitations: ["Observational comparison."],
    createdAt: now,
  });
  await db.insert(aiExplanations).values({
    publicId: "aix_privacy_fixture_01",
    reportId: report!.id,
    userId,
    riotAccountId,
    status: "fallback",
    locale: "tr",
    detail: "standard",
    tone: "supportive",
    sourceFindingIds: ["fnd_privacy_fixture_01"],
    inputHash: "6".repeat(64),
    cacheKey: "7".repeat(64),
    promptVersion: "coaching-explanation-v1.0.0",
    providerPolicyVersion: "ai-provider-policy-v1.0.0",
    responseSchemaVersion: "ai-explanation-response-v1",
    payload: {
      summary: "Doğrulanmış kanıtın deterministik özeti.",
      blocks: [
        {
          findingId: "fnd_privacy_fixture_01",
          title: "Kaynak verimliliği",
          explanation: "Kaydedilen kanıt mevcut bir güçlü yön gösteriyor.",
          evidenceFactIds: ["fact-privacy-1"],
          uncertainty: "Bu ilişki tek başına neden göstermez.",
        },
      ],
      limitations: ["Yalnızca doğrulanmış bulgular kullanıldı."],
    },
    fallbackReason: "provider_unavailable",
    providerId: "summonstats-deterministic",
    modelId: "deterministic-fallback-v1",
    inputTokens: 0,
    outputTokens: 0,
    costMicros: 0,
    requestedAt: now,
    generatedAt: now,
    updatedAt: now,
  });
  await db.insert(jobRuns).values({
    queue: "analytics",
    jobType: "ai.explanation.generate",
    idempotencyKey: "5".repeat(64),
    trigger: "owner_request",
    priority: 70,
    subjectRef: "aix_privacy_fixture_01",
    methodVersion: "ai-explanation-job-v1.0.0",
    queuedAt: now,
    availableAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(performanceScoreSnapshots).values({
    publicId: "psc_privacy_fixture_01",
    reportId: report!.id,
    userId,
    riotAccountId,
    status: "computed",
    scoreBasisPoints: 6_825,
    confidenceBasisPoints: 8_200,
    availableWeightBasisPoints: 8_000,
    categoryScores: [
      "lane_execution",
      "resource_efficiency",
      "combat_impact",
      "map_objective_impact",
    ].map((category, index) => ({
      category: category as
        | "lane_execution"
        | "resource_efficiency"
        | "combat_impact"
        | "map_objective_impact",
      score: 65 + index,
      baseWeight: [0.2, 0.2, 0.25, 0.15][index]!,
      appliedWeight: [0.25, 0.25, 0.3125, 0.1875][index]!,
      evidenceCount: 2,
      evidenceIds: [`fact-${index}-1`, `fact-${index}-2`],
      confidenceNumeric: 0.82,
      minimumEffectiveSample: 800,
    })),
    limitations: ["Private experimental score."],
    sourceWindowMatches: 20,
    methodologyVersion: "performance-score-v1.0.0-experimental",
    generatedAt: now,
    createdAt: now,
  });
  await db.insert(improvementGoals).values({
    publicId: "gol_privacy_fixture_01",
    userId,
    riotAccountId,
    category: "resource_efficiency",
    direction: "at_least",
    targetBasisPoints: 7_000,
    windowMatches: 20,
    minimumSnapshots: 4,
    status: "active",
    sourceFindingIds: ["fnd_privacy_fixture_01"],
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(weeklySummaries).values({
    publicId: "wsm_privacy_fixture_01",
    userId,
    riotAccountId,
    status: "generated",
    periodStart: new Date("2026-07-08T10:00:00.000Z"),
    periodEnd: now,
    payload: {
      coveredMatches: 4,
      patternCount: 1,
      findingCount: 1,
      overallTrend: { status: "insufficient_data", sampleCount: 1 },
      limitations: ["Deterministic summary."],
    },
    methodologyVersion: "weekly-summary-v1.0.0",
    generatedAt: now,
    createdAt: now,
  });
}

describe("account privacy data lifecycle", () => {
  it("builds an explicit owner export without authentication secrets", async () => {
    const { db, repository } = await createTestDatabase();
    const [user] = await db
      .insert(applicationUsers)
      .values({
        publicId: "usr_export_fixture_01",
        email: "owner@example.com",
        name: "Owner",
        emailVerified: now,
      })
      .returning();
    await db.insert(userPreferences).values({
      userId: user!.id,
      locale: "tr",
      timezone: "Europe/Istanbul",
      analyticsConsent: true,
    });
    await db.insert(applicationDevices).values({
      userId: user!.id,
      publicId: "dev_export_fixture_01",
      displayName: "Windows",
      publicKeyHash: "d".repeat(64),
    });
    const [riot] = await db
      .insert(riotAccounts)
      .values({
        publicId: "ply_export_owned_01",
        puuidCiphertext: "ciphertext:export-owned",
        puuidLookupHash: "8".repeat(64),
        puuidKeyVersion: 1,
        currentGameName: "Export Owner",
        currentTagLine: "TR1",
        identityRefreshedAt: now,
      })
      .returning();
    await db.insert(userRiotAccountLinks).values({
      userId: user!.id,
      riotAccountId: riot!.id,
      relationship: "owned",
      evidenceType: "rso",
      evidenceReference: "approved-rso-proof",
      verifiedAt: now,
    });
    await insertPersonalAnalysisFixture(
      db as unknown as SummonStatsDatabase,
      user!.id,
      riot!.id,
    );
    await db.insert(authSessions).values({
      userId: user!.id,
      sessionToken: "super-secret-session-token",
      expires: new Date("2026-07-16T10:00:00.000Z"),
    });
    await db.insert(accountPrivacyRequests).values({
      publicId: "prq_export_snapshot_01",
      userId: user!.id,
      requestType: "export",
      status: "processing",
      idempotencyKey: "a".repeat(64),
    });

    const snapshot: AccountExportSnapshot =
      await repository.buildExportSnapshot(
        claim(user!.id, "prq_export_snapshot_01", "export"),
        now,
      );
    expect(snapshot).toMatchObject({
      schemaVersion: "account-export-v3",
      account: { userId: "usr_export_fixture_01", email: "owner@example.com" },
      preferences: { analyticsConsent: true },
      personalAnalysis: {
        reports: [{ reportId: "rpt_privacy_fixture_01" }],
        findings: [{ findingId: "fnd_privacy_fixture_01" }],
        explanations: [
          {
            explanationId: "aix_privacy_fixture_01",
            status: "fallback",
            costMicros: 0,
          },
        ],
        scores: [{ scoreId: "psc_privacy_fixture_01", score: 68.25 }],
        goals: [{ goalId: "gol_privacy_fixture_01", targetValue: 70 }],
        weeklySummaries: [{ summaryId: "wsm_privacy_fixture_01" }],
      },
      devices: [{ deviceId: "dev_export_fixture_01" }],
    });
    expect(JSON.stringify(snapshot)).not.toContain(
      "super-secret-session-token",
    );
    expect(JSON.stringify(snapshot)).not.toContain("d".repeat(64));
  });

  it("authorizes downloads by owner and expires storage metadata idempotently", async () => {
    const { db, repository } = await createTestDatabase();
    const [owner, other] = await db
      .insert(applicationUsers)
      .values([
        { email: "download-owner@example.com" },
        { email: "download-other@example.com" },
      ])
      .returning();
    const expiresAt = new Date("2026-07-15T11:00:00.000Z");
    await db.insert(accountPrivacyRequests).values({
      publicId: "prq_download_fixture_01",
      userId: owner!.id,
      requestType: "export",
      status: "completed",
      idempotencyKey: "b".repeat(64),
      exportObjectKey: "account-exports/prq_download_fixture_01.ssae",
      exportExpiresAt: expiresAt,
      exportContentSha256: "c".repeat(64),
      exportByteLength: 512,
      exportKeyVersion: 2,
      completedAt: now,
    });

    await expect(
      repository.getExportDownload(owner!.id, "prq_download_fixture_01", now),
    ).resolves.toMatchObject({ keyVersion: 2, byteLength: 512 });
    await expect(
      repository.getExportDownload(other!.id, "prq_download_fixture_01", now),
    ).resolves.toBeNull();
    const expiredAt = new Date("2026-07-15T11:00:01.000Z");
    await expect(repository.listExpiredExports(expiredAt)).resolves.toEqual([
      {
        requestId: "prq_download_fixture_01",
        objectKey: "account-exports/prq_download_fixture_01.ssae",
      },
    ]);
    await repository.markExportDeleted(
      "prq_download_fixture_01",
      "account-exports/prq_download_fixture_01.ssae",
      expiredAt,
    );
    await repository.markExportDeleted(
      "prq_download_fixture_01",
      "account-exports/prq_download_fixture_01.ssae",
      expiredAt,
    );
    const [expired] = await db
      .select()
      .from(accountPrivacyRequests)
      .where(eq(accountPrivacyRequests.publicId, "prq_download_fixture_01"));
    expect(expired).toMatchObject({
      status: "expired",
      exportObjectKey: null,
      exportExpiresAt: null,
      exportContentSha256: "c".repeat(64),
      exportDeletedAt: expiredAt,
    });
  });

  it("purges direct account data, suppresses verified Riot identity, and schedules rebuild once", async () => {
    const { db, repository } = await createTestDatabase();
    const [user] = await db
      .insert(applicationUsers)
      .values({
        publicId: "usr_delete_fixture_01",
        email: "delete-me@example.com",
        name: "Delete Me",
        lifecycleState: "deletion_requested",
      })
      .returning();
    await db.insert(authVerificationTokens).values({
      identifier: "delete-me@example.com",
      token: "verification-secret",
      expires: new Date("2026-07-16T10:00:00.000Z"),
    });
    await db.insert(authSessions).values({
      userId: user!.id,
      sessionToken: "deletion-session-secret",
      expires: new Date("2026-07-16T10:00:00.000Z"),
    });
    await db.insert(applicationDevices).values({
      userId: user!.id,
      displayName: "Delete device",
      publicKeyHash: "e".repeat(64),
    });
    await db.insert(userPreferences).values({ userId: user!.id });
    await db.insert(savedMatchups).values({
      userId: user!.id,
      championId: 1,
      opponentChampionId: 2,
      role: "TOP",
    });
    const [owned] = await db
      .insert(riotAccounts)
      .values({
        publicId: "ply_delete_owned_01",
        puuidCiphertext: "ciphertext:owned-delete",
        puuidLookupHash: "f".repeat(64),
        puuidKeyVersion: 1,
        currentGameName: "Delete Owned",
        currentTagLine: "EUW",
        identityRefreshedAt: now,
      })
      .returning();
    await db.insert(userRiotAccountLinks).values({
      userId: user!.id,
      riotAccountId: owned!.id,
      relationship: "owned",
      evidenceType: "rso",
      evidenceReference: "approved-rso-proof",
      verifiedAt: now,
    });
    await insertPersonalAnalysisFixture(
      db as unknown as SummonStatsDatabase,
      user!.id,
      owned!.id,
    );
    await db.insert(accountPrivacyRequests).values([
      {
        publicId: "prq_old_export_01",
        userId: user!.id,
        requestType: "export",
        status: "completed",
        idempotencyKey: "1".repeat(64),
        exportObjectKey: "account-exports/prq_old_export_01.ssae",
        exportExpiresAt: new Date("2026-07-16T10:00:00.000Z"),
        exportContentSha256: "2".repeat(64),
        exportByteLength: 256,
        exportKeyVersion: 1,
        completedAt: now,
      },
      {
        publicId: "prq_delete_fixture_01",
        userId: user!.id,
        requestType: "delete",
        status: "processing",
        idempotencyKey: "3".repeat(64),
      },
    ]);
    const deletion = claim(user!.id, "prq_delete_fixture_01", "delete");
    await expect(repository.prepareAccountPurge(deletion)).resolves.toEqual({
      objectKeys: ["account-exports/prq_old_export_01.ssae"],
    });
    await expect(repository.commitAccountPurge(deletion, now)).resolves.toEqual(
      {
        ownedRiotAccounts: 1,
        exportArtifacts: 1,
        rebuildJobs: 1,
      },
    );
    await expect(repository.commitAccountPurge(deletion, now)).resolves.toEqual(
      {
        ownedRiotAccounts: 0,
        exportArtifacts: 0,
        rebuildJobs: 0,
      },
    );

    const [scrubbed] = await db
      .select()
      .from(applicationUsers)
      .where(eq(applicationUsers.id, user!.id));
    expect(scrubbed).toMatchObject({
      name: null,
      emailVerified: null,
      image: null,
      lifecycleState: "deletion_requested",
    });
    expect(scrubbed!.email).toMatch(/^deleted-[a-f0-9]+@invalid\.summonstats$/);
    await expect(db.select().from(authSessions)).resolves.toHaveLength(0);
    await expect(
      db.select().from(authVerificationTokens),
    ).resolves.toHaveLength(0);
    await expect(db.select().from(applicationDevices)).resolves.toHaveLength(0);
    await expect(db.select().from(savedMatchups)).resolves.toHaveLength(0);
    await expect(db.select().from(analysisReports)).resolves.toHaveLength(0);
    await expect(db.select().from(structuredFindings)).resolves.toHaveLength(0);
    await expect(db.select().from(aiExplanations)).resolves.toHaveLength(0);
    await expect(
      db.select().from(performanceScoreSnapshots),
    ).resolves.toHaveLength(0);
    await expect(db.select().from(improvementGoals)).resolves.toHaveLength(0);
    await expect(db.select().from(weeklySummaries)).resolves.toHaveLength(0);
    await expect(db.select().from(riotAccounts)).resolves.toHaveLength(0);
    await expect(db.select().from(suppressionTombstones)).resolves.toHaveLength(
      1,
    );
    const rebuilds = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.jobType, "privacy.projection-rebuild"));
    expect(rebuilds).toHaveLength(1);
    const cancelledAiJobs = await db
      .select()
      .from(jobRuns)
      .where(eq(jobRuns.jobType, "ai.explanation.generate"));
    expect(cancelledAiJobs).toEqual([
      expect.objectContaining({ status: "cancelled" }),
    ]);
    await expect(db.select().from(auditLogs)).resolves.toHaveLength(1);
  });
});
