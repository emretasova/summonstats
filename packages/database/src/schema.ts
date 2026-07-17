import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { platforms } from "@summonstats/contracts/platform";

export const regionalClusters = ["AMERICAS", "EUROPE", "ASIA", "SEA"] as const;
export const sourceParserStatuses = [
  "captured",
  "validated",
  "normalized",
  "quarantined",
  "expired",
] as const;
export const accountLifecycleStates = [
  "active",
  "suppressed",
  "deleted",
] as const;
export const officialRankTiers = [
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "EMERALD",
  "DIAMOND",
  "MASTER",
  "GRANDMASTER",
  "CHALLENGER",
] as const;
export const jobQueues = [
  "interactive",
  "discovery",
  "ingestion",
  "normalization",
  "analytics",
  "maintenance",
] as const;
export const jobRunStatuses = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "dead_lettered",
  "cancelled",
] as const;
export const deletionStatuses = [
  "requested",
  "suppressed",
  "purging",
  "rebuilding",
  "completed",
  "failed",
] as const;
export const projectionRebuildStatuses = [
  "current",
  "pending",
  "rebuilding",
  "failed",
] as const;
export const applicationLocales = ["en", "tr"] as const;
export const applicationUserLifecycleStates = [
  "active",
  "deletion_requested",
  "deleted",
] as const;
export const applicationRoles = ["admin", "analyst", "support"] as const;
export const riotAccountRelationships = ["saved", "followed", "owned"] as const;
export const ownershipEvidenceTypes = ["none", "rso"] as const;
export const privacyRequestTypes = ["export", "delete"] as const;
export const privacyRequestStatuses = [
  "requested",
  "processing",
  "completed",
  "failed",
  "expired",
] as const;
export const matchupRoles = [
  "TOP",
  "JUNGLE",
  "MIDDLE",
  "BOTTOM",
  "UTILITY",
] as const;
export const analysisCategories = [
  "lane_execution",
  "resource_efficiency",
  "combat_impact",
  "map_objective_impact",
  "vision_information",
  "decision_consistency",
] as const;
export const analysisReportStatuses = [
  "pending",
  "completed",
  "suppressed",
  "failed",
] as const;
export const analysisSeverities = ["positive", "neutral", "attention"] as const;
export const performanceScoreStatuses = ["computed", "suppressed"] as const;
export const improvementGoalStatuses = [
  "active",
  "achieved",
  "paused",
  "archived",
] as const;
export const improvementGoalDirections = ["at_least", "at_most"] as const;
export const weeklySummaryStatuses = ["generated", "no_data"] as const;
export const aiExplanationStatuses = [
  "pending",
  "processing",
  "generated",
  "fallback",
  "failed",
] as const;

export const riotPlatformEnum = pgEnum("riot_platform", platforms);
export const regionalClusterEnum = pgEnum("regional_cluster", regionalClusters);
export const sourceParserStatusEnum = pgEnum(
  "source_parser_status",
  sourceParserStatuses,
);
export const accountLifecycleStateEnum = pgEnum(
  "account_lifecycle_state",
  accountLifecycleStates,
);
export const officialRankTierEnum = pgEnum(
  "official_rank_tier",
  officialRankTiers,
);
export const jobQueueEnum = pgEnum("job_queue", jobQueues);
export const jobRunStatusEnum = pgEnum("job_run_status", jobRunStatuses);
export const deletionStatusEnum = pgEnum("deletion_status", deletionStatuses);
export const projectionRebuildStatusEnum = pgEnum(
  "projection_rebuild_status",
  projectionRebuildStatuses,
);
export const applicationLocaleEnum = pgEnum(
  "application_locale",
  applicationLocales,
);
export const applicationUserLifecycleStateEnum = pgEnum(
  "application_user_lifecycle_state",
  applicationUserLifecycleStates,
);
export const applicationRoleEnum = pgEnum("application_role", applicationRoles);
export const riotAccountRelationshipEnum = pgEnum(
  "riot_account_relationship",
  riotAccountRelationships,
);
export const ownershipEvidenceTypeEnum = pgEnum(
  "ownership_evidence_type",
  ownershipEvidenceTypes,
);
export const privacyRequestTypeEnum = pgEnum(
  "privacy_request_type",
  privacyRequestTypes,
);
export const privacyRequestStatusEnum = pgEnum(
  "privacy_request_status",
  privacyRequestStatuses,
);
export const matchupRoleEnum = pgEnum("matchup_role", matchupRoles);
export const analysisCategoryEnum = pgEnum(
  "analysis_category",
  analysisCategories,
);
export const analysisReportStatusEnum = pgEnum(
  "analysis_report_status",
  analysisReportStatuses,
);
export const analysisSeverityEnum = pgEnum(
  "analysis_severity",
  analysisSeverities,
);
export const aiExplanationStatusEnum = pgEnum(
  "ai_explanation_status",
  aiExplanationStatuses,
);
export const performanceScoreStatusEnum = pgEnum(
  "performance_score_status",
  performanceScoreStatuses,
);
export const improvementGoalStatusEnum = pgEnum(
  "improvement_goal_status",
  improvementGoalStatuses,
);
export const improvementGoalDirectionEnum = pgEnum(
  "improvement_goal_direction",
  improvementGoalDirections,
);
export const weeklySummaryStatusEnum = pgEnum(
  "weekly_summary_status",
  weeklySummaryStatuses,
);

const utcTimestamp = (name: string) =>
  timestamp(name, { mode: "date", withTimezone: true });

export const sourceObjects = pgTable(
  "source_object",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    endpointFamily: varchar("endpoint_family", { length: 64 }).notNull(),
    route: varchar("route", { length: 32 }).notNull(),
    regionalCluster: regionalClusterEnum("regional_cluster"),
    objectKey: text("object_key").notNull(),
    checksumSha256: varchar("checksum_sha256", { length: 64 }).notNull(),
    capturedAt: utcTimestamp("captured_at").notNull(),
    expiresAt: utcTimestamp("expires_at").notNull(),
    parserStatus: sourceParserStatusEnum("parser_status")
      .default("captured")
      .notNull(),
    parserVersion: varchar("parser_version", { length: 64 }),
    schemaHash: varchar("schema_hash", { length: 64 }),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("source_object_object_key_uidx").on(table.objectKey),
    index("source_object_expiry_idx").on(table.expiresAt),
    index("source_object_parser_status_idx").on(
      table.parserStatus,
      table.capturedAt,
    ),
    check(
      "source_object_checksum_sha256_check",
      sql`length(${table.checksumSha256}) = 64`,
    ),
    check(
      "source_object_expiry_check",
      sql`${table.expiresAt} > ${table.capturedAt}`,
    ),
  ],
);

export const riotAccounts = pgTable(
  "riot_account",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 }).notNull(),
    puuidCiphertext: text("puuid_ciphertext").notNull(),
    puuidLookupHash: varchar("puuid_lookup_hash", { length: 64 }).notNull(),
    puuidKeyVersion: integer("puuid_key_version").notNull(),
    currentGameName: varchar("current_game_name", { length: 127 }).notNull(),
    currentTagLine: varchar("current_tag_line", { length: 32 }).notNull(),
    identityRefreshedAt: utcTimestamp("identity_refreshed_at").notNull(),
    lifecycleState: accountLifecycleStateEnum("lifecycle_state")
      .default("active")
      .notNull(),
    discoveredAt: utcTimestamp("discovered_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("riot_account_public_id_uidx").on(table.publicId),
    uniqueIndex("riot_account_puuid_lookup_hash_uidx").on(
      table.puuidLookupHash,
    ),
    index("riot_account_current_riot_id_idx").on(
      table.currentGameName,
      table.currentTagLine,
    ),
    index("riot_account_lifecycle_idx").on(table.lifecycleState),
    check(
      "riot_account_public_id_check",
      sql`${table.publicId} ~ '^ply_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "riot_account_puuid_lookup_hash_check",
      sql`length(${table.puuidLookupHash}) = 64`,
    ),
    check("riot_account_key_version_check", sql`${table.puuidKeyVersion} > 0`),
  ],
);

export const applicationUsers = pgTable(
  "application_user",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('usr_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    name: varchar("name", { length: 160 }),
    email: varchar("email", { length: 320 }).notNull(),
    emailVerified: utcTimestamp("email_verified"),
    image: text("image"),
    locale: applicationLocaleEnum("locale").default("en").notNull(),
    timezone: varchar("timezone", { length: 64 }).default("UTC").notNull(),
    lifecycleState: applicationUserLifecycleStateEnum("lifecycle_state")
      .default("active")
      .notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
    deletedAt: utcTimestamp("deleted_at"),
  },
  (table) => [
    uniqueIndex("application_user_public_id_uidx").on(table.publicId),
    uniqueIndex("application_user_email_uidx").on(table.email),
    index("application_user_lifecycle_idx").on(
      table.lifecycleState,
      table.updatedAt,
    ),
    check(
      "application_user_public_id_check",
      sql`${table.publicId} ~ '^usr_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "application_user_email_normalized_check",
      sql`${table.email} = lower(${table.email})`,
    ),
  ],
);

// Auth.js requires an accounts table even though the current M4 provider is
// email-only. This constraint deliberately prevents OAuth/RSO token storage
// until a separately reviewed encrypted provider adapter is implemented.
export const authIdentities = pgTable(
  "auth_identity",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 32 }).notNull(),
    provider: varchar("provider", { length: 64 }).notNull(),
    providerAccountId: varchar("provider_account_id", {
      length: 255,
    }).notNull(),
    refresh_token: text("refresh_token_ciphertext"),
    access_token: text("access_token_ciphertext"),
    expires_at: integer("expires_at"),
    token_type: varchar("token_type", { length: 32 }),
    scope: text("scope"),
    id_token: text("id_token_ciphertext"),
    session_state: text("session_state"),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "auth_identity_provider_subject_pk",
      columns: [table.provider, table.providerAccountId],
    }),
    index("auth_identity_user_idx").on(table.userId),
    check(
      "auth_identity_oauth_provider_disabled_check",
      sql`${table.provider} = '__oauth_provider_disabled__'`,
    ),
  ],
);

export const authSessions = pgTable(
  "auth_session",
  {
    sessionToken: text("session_token").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    expires: utcTimestamp("expires").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("auth_session_user_idx").on(table.userId, table.expires),
    index("auth_session_expiry_idx").on(table.expires),
  ],
);

export const authVerificationTokens = pgTable(
  "auth_verification_token",
  {
    identifier: varchar("identifier", { length: 320 }).notNull(),
    token: text("token").notNull(),
    expires: utcTimestamp("expires").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "auth_verification_token_identifier_token_pk",
      columns: [table.identifier, table.token],
    }),
    index("auth_verification_token_expiry_idx").on(table.expires),
    check(
      "auth_verification_token_identifier_normalized_check",
      sql`${table.identifier} = lower(${table.identifier})`,
    ),
  ],
);

export const roleGrants = pgTable(
  "role_grant",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    role: applicationRoleEnum("role").notNull(),
    grantedByActorRef: varchar("granted_by_actor_ref", {
      length: 128,
    }).notNull(),
    grantedAt: utcTimestamp("granted_at").defaultNow().notNull(),
    revokedAt: utcTimestamp("revoked_at"),
  },
  (table) => [
    uniqueIndex("role_grant_user_role_uidx").on(table.userId, table.role),
    index("role_grant_active_idx").on(table.userId, table.revokedAt),
  ],
);

export const userPreferences = pgTable("user_preference", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => applicationUsers.id, { onDelete: "cascade" }),
  locale: applicationLocaleEnum("locale").default("en").notNull(),
  timezone: varchar("timezone", { length: 64 }).default("UTC").notNull(),
  analyticsConsent: boolean("analytics_consent").default(false).notNull(),
  productEmailConsent: boolean("product_email_consent")
    .default(false)
    .notNull(),
  updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
});

export const userRiotAccountLinks = pgTable(
  "user_riot_account_link",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    relationship: riotAccountRelationshipEnum("relationship").notNull(),
    evidenceType: ownershipEvidenceTypeEnum("evidence_type")
      .default("none")
      .notNull(),
    evidenceReference: varchar("evidence_reference", { length: 128 }),
    verifiedAt: utcTimestamp("verified_at"),
    revokedAt: utcTimestamp("revoked_at"),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_riot_account_link_membership_uidx").on(
      table.userId,
      table.riotAccountId,
    ),
    index("user_riot_account_link_user_idx").on(
      table.userId,
      table.relationship,
    ),
    check(
      "user_riot_account_link_ownership_evidence_check",
      sql`(
        (${table.relationship} = 'owned' and ${table.evidenceType} = 'rso' and ${table.verifiedAt} is not null)
        or
        (${table.relationship} <> 'owned' and ${table.evidenceType} = 'none' and ${table.verifiedAt} is null)
      )`,
    ),
  ],
);

export const savedMatchups = pgTable(
  "saved_matchup",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    championId: integer("champion_id").notNull(),
    opponentChampionId: integer("opponent_champion_id").notNull(),
    role: matchupRoleEnum("role").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("saved_matchup_user_cohort_uidx").on(
      table.userId,
      table.championId,
      table.opponentChampionId,
      table.role,
    ),
    index("saved_matchup_user_idx").on(table.userId, table.createdAt),
    check("saved_matchup_champion_check", sql`${table.championId} > 0`),
    check("saved_matchup_opponent_check", sql`${table.opponentChampionId} > 0`),
    check(
      "saved_matchup_distinct_champions_check",
      sql`${table.championId} <> ${table.opponentChampionId}`,
    ),
  ],
);

export const accountPrivacyRequests = pgTable(
  "account_privacy_request",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('prq_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    requestType: privacyRequestTypeEnum("request_type").notNull(),
    status: privacyRequestStatusEnum("status").default("requested").notNull(),
    idempotencyKey: varchar("idempotency_key", { length: 64 }).notNull(),
    exportObjectKey: text("export_object_key"),
    exportExpiresAt: utcTimestamp("export_expires_at"),
    exportContentSha256: varchar("export_content_sha256", { length: 64 }),
    exportByteLength: integer("export_byte_length"),
    exportKeyVersion: integer("export_key_version"),
    exportDeletedAt: utcTimestamp("export_deleted_at"),
    safeErrorCode: varchar("safe_error_code", { length: 64 }),
    requestedAt: utcTimestamp("requested_at").defaultNow().notNull(),
    completedAt: utcTimestamp("completed_at"),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("account_privacy_request_public_id_uidx").on(table.publicId),
    uniqueIndex("account_privacy_request_idempotency_uidx").on(
      table.idempotencyKey,
    ),
    index("account_privacy_request_user_status_idx").on(
      table.userId,
      table.status,
      table.requestedAt,
    ),
    check(
      "account_privacy_request_public_id_check",
      sql`${table.publicId} ~ '^prq_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "account_privacy_request_idempotency_key_check",
      sql`length(${table.idempotencyKey}) = 64`,
    ),
    check(
      "account_privacy_request_export_metadata_check",
      sql`(
        (${table.requestType} = 'delete' and ${table.exportObjectKey} is null and ${table.exportExpiresAt} is null and ${table.exportContentSha256} is null and ${table.exportByteLength} is null and ${table.exportKeyVersion} is null and ${table.exportDeletedAt} is null)
        or
        (${table.requestType} = 'export' and (
          (${table.exportObjectKey} is null and ${table.exportExpiresAt} is null and ${table.exportContentSha256} is null and ${table.exportByteLength} is null and ${table.exportKeyVersion} is null and ${table.exportDeletedAt} is null)
          or
          (${table.exportObjectKey} is not null and ${table.exportExpiresAt} is not null and length(${table.exportContentSha256}) = 64 and ${table.exportByteLength} > 0 and ${table.exportKeyVersion} > 0 and ${table.exportDeletedAt} is null)
          or
          (${table.exportObjectKey} is null and ${table.exportExpiresAt} is null and length(${table.exportContentSha256}) = 64 and ${table.exportByteLength} > 0 and ${table.exportKeyVersion} > 0 and ${table.exportDeletedAt} is not null)
        ))
      )`,
    ),
  ],
);

export interface StoredBenchmarkCohort {
  championId?: number;
  role: (typeof matchupRoles)[number];
  rankBands: string[];
  patches: string[];
  durationBucket: string;
  regionScope: string;
  fallbackLevel: 0 | 1 | 2;
}

export interface StoredBenchmarkDistribution {
  p05: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  minimum: number;
  maximum: number;
}

export const benchmarkSnapshots = pgTable(
  "benchmark_snapshot",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    metricKey: varchar("metric_key", { length: 64 }).notNull(),
    cohortKeyHash: varchar("cohort_key_hash", { length: 64 }).notNull(),
    cohort: jsonb("cohort").$type<StoredBenchmarkCohort>().notNull(),
    distribution: jsonb("distribution")
      .$type<StoredBenchmarkDistribution>()
      .notNull(),
    sampleSize: integer("sample_size").notNull(),
    effectiveSampleSize: integer("effective_sample_size").notNull(),
    benchmarkVersion: varchar("benchmark_version", { length: 64 }).notNull(),
    methodologyVersion: varchar("methodology_version", {
      length: 64,
    }).notNull(),
    sourceWatermark: varchar("source_watermark", { length: 128 }).notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("benchmark_snapshot_version_uidx").on(
      table.metricKey,
      table.cohortKeyHash,
      table.benchmarkVersion,
    ),
    index("benchmark_snapshot_lookup_idx").on(
      table.metricKey,
      table.generatedAt,
    ),
    check(
      "benchmark_snapshot_cohort_key_hash_check",
      sql`length(${table.cohortKeyHash}) = 64`,
    ),
    check("benchmark_snapshot_sample_check", sql`${table.sampleSize} >= 500`),
    check(
      "benchmark_snapshot_effective_sample_check",
      sql`${table.effectiveSampleSize} >= 500 and ${table.effectiveSampleSize} <= ${table.sampleSize}`,
    ),
  ],
);

export const analysisReports = pgTable(
  "analysis_report",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('rpt_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    status: analysisReportStatusEnum("status").default("pending").notNull(),
    visibility: varchar("visibility", { length: 16 })
      .default("private")
      .notNull(),
    windowMatches: smallint("window_matches").notNull(),
    sourceWindowHash: varchar("source_window_hash", { length: 64 }).notNull(),
    sourceWatermark: varchar("source_watermark", { length: 128 }).notNull(),
    analysisVersion: varchar("analysis_version", { length: 64 }).notNull(),
    safeErrorCode: varchar("safe_error_code", { length: 64 }),
    generatedAt: utcTimestamp("generated_at"),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("analysis_report_public_id_uidx").on(table.publicId),
    uniqueIndex("analysis_report_window_version_uidx").on(
      table.userId,
      table.riotAccountId,
      table.sourceWindowHash,
      table.analysisVersion,
    ),
    index("analysis_report_owner_idx").on(
      table.userId,
      table.riotAccountId,
      table.generatedAt,
    ),
    check(
      "analysis_report_public_id_check",
      sql`${table.publicId} ~ '^rpt_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "analysis_report_source_window_hash_check",
      sql`length(${table.sourceWindowHash}) = 64`,
    ),
    check(
      "analysis_report_visibility_check",
      sql`${table.visibility} = 'private'`,
    ),
    check(
      "analysis_report_window_check",
      sql`${table.windowMatches} in (10, 20, 50)`,
    ),
  ],
);

export interface StoredFindingEvidence {
  factId: string;
  labelKey: string;
  value: number | string | boolean;
  unit?: string;
  reliability: "reliable" | "partial" | "approximate";
}

export const structuredFindings = pgTable(
  "structured_finding",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('fnd_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => analysisReports.id, { onDelete: "cascade" }),
    matchId: varchar("match_id", { length: 68 }).notNull(),
    ruleId: varchar("rule_id", { length: 96 }).notNull(),
    ruleVersion: varchar("rule_version", { length: 64 }).notNull(),
    category: analysisCategoryEnum("category").notNull(),
    severity: analysisSeverityEnum("severity").notNull(),
    occurredAt: utcTimestamp("occurred_at").notNull(),
    evidence: jsonb("evidence").$type<StoredFindingEvidence[]>().notNull(),
    comparisonCohort: jsonb("comparison_cohort").$type<StoredBenchmarkCohort>(),
    sampleSize: integer("sample_size"),
    percentileBasisPoints: integer("percentile_basis_points"),
    confidenceBasisPoints: integer("confidence_basis_points").notNull(),
    repeatCount: smallint("repeat_count").default(1).notNull(),
    suggestedActionKey: varchar("suggested_action_key", { length: 96 }),
    limitations: jsonb("limitations").$type<string[]>().notNull(),
    benchmarkVersion: varchar("benchmark_version", { length: 64 }),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("structured_finding_public_id_uidx").on(table.publicId),
    uniqueIndex("structured_finding_report_rule_match_uidx").on(
      table.reportId,
      table.ruleId,
      table.ruleVersion,
      table.matchId,
      table.severity,
    ),
    index("structured_finding_report_idx").on(table.reportId, table.occurredAt),
    check(
      "structured_finding_public_id_check",
      sql`${table.publicId} ~ '^fnd_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "structured_finding_match_id_check",
      sql`${table.matchId} ~ '^mat_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "structured_finding_confidence_check",
      sql`${table.confidenceBasisPoints} between 0 and 10000`,
    ),
    check(
      "structured_finding_percentile_check",
      sql`${table.percentileBasisPoints} is null or ${table.percentileBasisPoints} between 0 and 10000`,
    ),
    check("structured_finding_repeat_check", sql`${table.repeatCount} > 0`),
  ],
);

export interface StoredAiExplanationBlock {
  findingId: string;
  title: string;
  explanation: string;
  evidenceFactIds: string[];
  uncertainty: string;
  actionId?: string;
}

export interface StoredAiExplanationPayload {
  summary: string;
  blocks: StoredAiExplanationBlock[];
  limitations: string[];
}

export const aiExplanations = pgTable(
  "ai_explanation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('aix_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => analysisReports.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    status: aiExplanationStatusEnum("status").default("pending").notNull(),
    visibility: varchar("visibility", { length: 16 })
      .default("private")
      .notNull(),
    locale: applicationLocaleEnum("locale").notNull(),
    detail: varchar("detail", { length: 16 }).notNull(),
    tone: varchar("tone", { length: 16 }).notNull(),
    sourceFindingIds: jsonb("source_finding_ids").$type<string[]>().notNull(),
    inputHash: varchar("input_hash", { length: 64 }).notNull(),
    cacheKey: varchar("cache_key", { length: 64 }),
    promptVersion: varchar("prompt_version", { length: 64 }).notNull(),
    providerPolicyVersion: varchar("provider_policy_version", {
      length: 64,
    }).notNull(),
    responseSchemaVersion: varchar("response_schema_version", {
      length: 64,
    }).notNull(),
    payload: jsonb("payload").$type<StoredAiExplanationPayload>(),
    fallbackReason: varchar("fallback_reason", { length: 64 }),
    safeErrorCode: varchar("safe_error_code", { length: 64 }),
    providerId: varchar("provider_id", { length: 96 }),
    modelId: varchar("model_id", { length: 128 }),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    costMicros: integer("cost_micros"),
    attempt: smallint("attempt").default(0).notNull(),
    maxAttempts: smallint("max_attempts").default(2).notNull(),
    availableAt: utcTimestamp("available_at").defaultNow().notNull(),
    leaseExpiresAt: utcTimestamp("lease_expires_at"),
    leaseTokenHash: varchar("lease_token_hash", { length: 64 }),
    requestedAt: utcTimestamp("requested_at").defaultNow().notNull(),
    generatedAt: utcTimestamp("generated_at"),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("ai_explanation_public_id_uidx").on(table.publicId),
    uniqueIndex("ai_explanation_owner_input_uidx").on(
      table.userId,
      table.riotAccountId,
      table.inputHash,
      table.promptVersion,
      table.providerPolicyVersion,
    ),
    index("ai_explanation_owner_idx").on(
      table.userId,
      table.riotAccountId,
      table.requestedAt,
    ),
    index("ai_explanation_claim_idx").on(table.status, table.availableAt),
    check(
      "ai_explanation_public_id_check",
      sql`${table.publicId} ~ '^aix_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "ai_explanation_visibility_check",
      sql`${table.visibility} = 'private'`,
    ),
    check(
      "ai_explanation_source_findings_check",
      sql`jsonb_typeof(${table.sourceFindingIds}) = 'array' and jsonb_array_length(${table.sourceFindingIds}) between 1 and 8`,
    ),
    check(
      "ai_explanation_input_hash_check",
      sql`length(${table.inputHash}) = 64`,
    ),
    check(
      "ai_explanation_cache_key_check",
      sql`${table.cacheKey} is null or length(${table.cacheKey}) = 64`,
    ),
    check(
      "ai_explanation_detail_check",
      sql`${table.detail} in ('concise', 'standard')`,
    ),
    check(
      "ai_explanation_tone_check",
      sql`${table.tone} in ('direct', 'supportive')`,
    ),
    check(
      "ai_explanation_attempt_check",
      sql`${table.attempt} between 0 and ${table.maxAttempts} and ${table.maxAttempts} between 1 and 3`,
    ),
    check(
      "ai_explanation_usage_check",
      sql`(${table.inputTokens} is null or ${table.inputTokens} >= 0) and (${table.outputTokens} is null or ${table.outputTokens} >= 0) and (${table.costMicros} is null or ${table.costMicros} >= 0)`,
    ),
    check(
      "ai_explanation_lease_check",
      sql`(
        ${table.status} = 'processing'
        and ${table.leaseExpiresAt} is not null
        and length(${table.leaseTokenHash}) = 64
      ) or (
        ${table.status} <> 'processing'
        and ${table.leaseExpiresAt} is null
        and ${table.leaseTokenHash} is null
      )`,
    ),
    check(
      "ai_explanation_lifecycle_check",
      sql`(
        ${table.status} in ('pending', 'processing')
        and ${table.payload} is null
        and ${table.generatedAt} is null
        and ${table.fallbackReason} is null
        and ${table.safeErrorCode} is null
      ) or (
        ${table.status} = 'generated'
        and ${table.payload} is not null
        and ${table.generatedAt} is not null
        and ${table.providerId} is not null
        and ${table.modelId} is not null
        and ${table.fallbackReason} is null
        and ${table.safeErrorCode} is null
      ) or (
        ${table.status} = 'fallback'
        and ${table.payload} is not null
        and ${table.generatedAt} is not null
        and ${table.fallbackReason} is not null
        and ${table.safeErrorCode} is null
      ) or (
        ${table.status} = 'failed'
        and ${table.payload} is null
        and ${table.safeErrorCode} is not null
      )`,
    ),
  ],
);

export interface StoredPerformanceCategoryScore {
  category: (typeof analysisCategories)[number];
  score: number;
  baseWeight: number;
  appliedWeight: number;
  evidenceCount: number;
  evidenceIds: string[];
  confidenceNumeric: number;
  minimumEffectiveSample: number;
}

export const performanceScoreSnapshots = pgTable(
  "performance_score_snapshot",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('psc_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => analysisReports.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    status: performanceScoreStatusEnum("status").notNull(),
    visibility: varchar("visibility", { length: 16 })
      .default("private")
      .notNull(),
    scoreBasisPoints: integer("score_basis_points"),
    confidenceBasisPoints: integer("confidence_basis_points"),
    availableWeightBasisPoints: integer("available_weight_basis_points"),
    categoryScores:
      jsonb("category_scores").$type<StoredPerformanceCategoryScore[]>(),
    limitations: jsonb("limitations").$type<string[]>().notNull(),
    suppressionReason: varchar("suppression_reason", { length: 64 }),
    sourceWindowMatches: smallint("source_window_matches").notNull(),
    methodologyVersion: varchar("methodology_version", {
      length: 64,
    }).notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("performance_score_public_id_uidx").on(table.publicId),
    uniqueIndex("performance_score_report_uidx").on(table.reportId),
    index("performance_score_owner_idx").on(
      table.userId,
      table.riotAccountId,
      table.generatedAt,
    ),
    check(
      "performance_score_public_id_check",
      sql`${table.publicId} ~ '^psc_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "performance_score_visibility_check",
      sql`${table.visibility} = 'private'`,
    ),
    check(
      "performance_score_window_check",
      sql`${table.sourceWindowMatches} in (10, 20, 50)`,
    ),
    check(
      "performance_score_value_check",
      sql`${table.scoreBasisPoints} is null or ${table.scoreBasisPoints} between 0 and 10000`,
    ),
    check(
      "performance_score_confidence_check",
      sql`${table.confidenceBasisPoints} is null or ${table.confidenceBasisPoints} between 0 and 10000`,
    ),
    check(
      "performance_score_lifecycle_check",
      sql`(
        ${table.status} = 'computed'
        and ${table.scoreBasisPoints} is not null
        and ${table.confidenceBasisPoints} is not null
        and ${table.availableWeightBasisPoints} is not null
        and ${table.categoryScores} is not null
        and ${table.suppressionReason} is null
      ) or (
        ${table.status} = 'suppressed'
        and ${table.scoreBasisPoints} is null
        and ${table.suppressionReason} is not null
      )`,
    ),
  ],
);

export const improvementGoals = pgTable(
  "improvement_goal",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('gol_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    category: analysisCategoryEnum("category").notNull(),
    direction: improvementGoalDirectionEnum("direction").notNull(),
    targetBasisPoints: integer("target_basis_points").notNull(),
    windowMatches: smallint("window_matches").notNull(),
    minimumSnapshots: smallint("minimum_snapshots").notNull(),
    status: improvementGoalStatusEnum("status").default("active").notNull(),
    sourceFindingIds: jsonb("source_finding_ids").$type<string[]>().notNull(),
    currentValueBasisPoints: integer("current_value_basis_points"),
    achievedAt: utcTimestamp("achieved_at"),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("improvement_goal_public_id_uidx").on(table.publicId),
    index("improvement_goal_owner_status_idx").on(
      table.userId,
      table.riotAccountId,
      table.status,
    ),
    check(
      "improvement_goal_public_id_check",
      sql`${table.publicId} ~ '^gol_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "improvement_goal_target_check",
      sql`${table.targetBasisPoints} between 0 and 10000`,
    ),
    check(
      "improvement_goal_window_check",
      sql`${table.windowMatches} in (10, 20, 50)`,
    ),
    check(
      "improvement_goal_minimum_check",
      sql`${table.minimumSnapshots} between 2 and ${table.windowMatches}`,
    ),
  ],
);

export interface StoredWeeklySummaryPayload {
  coveredMatches: number;
  patternCount: number;
  findingCount: number;
  topStrength?: Record<string, unknown>;
  topFocus?: Record<string, unknown>;
  overallTrend: Record<string, unknown>;
  limitations: string[];
}

export const weeklySummaries = pgTable(
  "weekly_summary",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('wsm_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    status: weeklySummaryStatusEnum("status").notNull(),
    periodStart: utcTimestamp("period_start").notNull(),
    periodEnd: utcTimestamp("period_end").notNull(),
    payload: jsonb("payload").$type<StoredWeeklySummaryPayload>().notNull(),
    methodologyVersion: varchar("methodology_version", {
      length: 64,
    }).notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("weekly_summary_public_id_uidx").on(table.publicId),
    uniqueIndex("weekly_summary_owner_period_uidx").on(
      table.userId,
      table.riotAccountId,
      table.periodStart,
      table.methodologyVersion,
    ),
    index("weekly_summary_owner_idx").on(
      table.userId,
      table.riotAccountId,
      table.periodEnd,
    ),
    check(
      "weekly_summary_public_id_check",
      sql`${table.publicId} ~ '^wsm_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "weekly_summary_period_check",
      sql`${table.periodEnd} > ${table.periodStart} and ${table.periodEnd} <= ${table.periodStart} + interval '8 days'`,
    ),
  ],
);

export const applicationDevices = pgTable(
  "application_device",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('dev_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => applicationUsers.id, { onDelete: "cascade" }),
    displayName: varchar("display_name", { length: 120 }).notNull(),
    publicKeyHash: varchar("public_key_hash", { length: 64 }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    lastSeenAt: utcTimestamp("last_seen_at"),
    revokedAt: utcTimestamp("revoked_at"),
  },
  (table) => [
    uniqueIndex("application_device_public_id_uidx").on(table.publicId),
    uniqueIndex("application_device_user_key_uidx").on(
      table.userId,
      table.publicKeyHash,
    ),
    index("application_device_user_idx").on(table.userId, table.revokedAt),
    check(
      "application_device_public_id_check",
      sql`${table.publicId} ~ '^dev_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "application_device_public_key_hash_check",
      sql`length(${table.publicKeyHash}) = 64`,
    ),
  ],
);

export const riotPlatformAccounts = pgTable(
  "riot_platform_account",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    platform: riotPlatformEnum("platform").notNull(),
    summonerIdCiphertext: text("summoner_id_ciphertext"),
    summonerIdKeyVersion: integer("summoner_id_key_version"),
    profileIconId: integer("profile_icon_id"),
    summonerLevel: integer("summoner_level"),
    lastResolvedAt: utcTimestamp("last_resolved_at").notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("riot_platform_account_membership_uidx").on(
      table.riotAccountId,
      table.platform,
    ),
    index("riot_platform_account_platform_idx").on(
      table.platform,
      table.lastResolvedAt,
    ),
    check(
      "riot_platform_account_summoner_level_check",
      sql`${table.summonerLevel} is null or ${table.summonerLevel} >= 0`,
    ),
    check(
      "riot_platform_account_key_version_check",
      sql`${table.summonerIdKeyVersion} is null or ${table.summonerIdKeyVersion} > 0`,
    ),
  ],
);

export const rankSnapshots = pgTable(
  "rank_snapshot",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    platformAccountId: uuid("platform_account_id")
      .notNull()
      .references(() => riotPlatformAccounts.id, { onDelete: "cascade" }),
    sourceObjectId: uuid("source_object_id").references(
      () => sourceObjects.id,
      {
        onDelete: "set null",
      },
    ),
    queueId: smallint("queue_id").default(420).notNull(),
    tier: officialRankTierEnum("tier").notNull(),
    division: varchar("division", { length: 3 }),
    leaguePoints: integer("league_points").notNull(),
    wins: integer("wins").notNull(),
    losses: integer("losses").notNull(),
    observedAt: utcTimestamp("observed_at").notNull(),
    sourceVersion: varchar("source_version", { length: 64 }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("rank_snapshot_observation_uidx").on(
      table.platformAccountId,
      table.queueId,
      table.observedAt,
    ),
    index("rank_snapshot_current_idx").on(
      table.platformAccountId,
      table.queueId,
      table.observedAt,
    ),
    check("rank_snapshot_queue_check", sql`${table.queueId} = 420`),
    check("rank_snapshot_lp_check", sql`${table.leaguePoints} >= 0`),
    check("rank_snapshot_wins_check", sql`${table.wins} >= 0`),
    check("rank_snapshot_losses_check", sql`${table.losses} >= 0`),
  ],
);

export interface StoredParticipantPurchase {
  timestampMs: number;
  itemId: number;
}

export interface StoredTimelineEventAssistants {
  participantIds: number[];
}

export interface StoredAggregateMetric {
  value: number;
  sampleSize: number;
  confidence: number;
  methodologyVersion: string;
}

export const normalizedMatches = pgTable(
  "normalized_match",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('mat_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    sourceObjectId: uuid("source_object_id")
      .notNull()
      .references(() => sourceObjects.id, { onDelete: "restrict" }),
    riotMatchIdCiphertext: text("riot_match_id_ciphertext").notNull(),
    riotMatchIdLookupHash: varchar("riot_match_id_lookup_hash", {
      length: 64,
    }).notNull(),
    riotMatchIdKeyVersion: integer("riot_match_id_key_version").notNull(),
    platform: riotPlatformEnum("platform").notNull(),
    regionalCluster: regionalClusterEnum("regional_cluster").notNull(),
    queueId: smallint("queue_id").default(420).notNull(),
    gameVersion: varchar("game_version", { length: 64 }).notNull(),
    dataDragonVersion: varchar("data_dragon_version", { length: 32 }),
    gameStartedAt: utcTimestamp("game_started_at").notNull(),
    gameEndedAt: utcTimestamp("game_ended_at").notNull(),
    durationSeconds: integer("duration_seconds").notNull(),
    normalizationVersion: varchar("normalization_version", {
      length: 64,
    }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("normalized_match_public_id_uidx").on(table.publicId),
    uniqueIndex("normalized_match_riot_lookup_uidx").on(
      table.riotMatchIdLookupHash,
    ),
    index("normalized_match_platform_started_idx").on(
      table.platform,
      table.gameStartedAt,
    ),
    index("normalized_match_patch_queue_idx").on(
      table.gameVersion,
      table.queueId,
      table.gameStartedAt,
    ),
    check(
      "normalized_match_public_id_check",
      sql`${table.publicId} ~ '^mat_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "normalized_match_lookup_hash_check",
      sql`length(${table.riotMatchIdLookupHash}) = 64`,
    ),
    check(
      "normalized_match_key_version_check",
      sql`${table.riotMatchIdKeyVersion} > 0`,
    ),
    check("normalized_match_queue_check", sql`${table.queueId} = 420`),
    check(
      "normalized_match_time_check",
      sql`${table.gameEndedAt} >= ${table.gameStartedAt} and ${table.durationSeconds} > 0`,
    ),
  ],
);

export const normalizedMatchParticipants = pgTable(
  "normalized_match_participant",
  {
    matchId: uuid("match_id")
      .notNull()
      .references(() => normalizedMatches.id, { onDelete: "cascade" }),
    participantId: smallint("participant_id").notNull(),
    riotAccountId: uuid("riot_account_id").references(() => riotAccounts.id, {
      onDelete: "set null",
    }),
    subjectLookupHash: varchar("subject_lookup_hash", { length: 64 }).notNull(),
    teamId: smallint("team_id").notNull(),
    championId: integer("champion_id").notNull(),
    role: matchupRoleEnum("role"),
    win: boolean("win").notNull(),
    kills: smallint("kills").notNull(),
    deaths: smallint("deaths").notNull(),
    assists: smallint("assists").notNull(),
    creepScore: integer("creep_score").notNull(),
    goldEarned: integer("gold_earned").notNull(),
    visionScore: integer("vision_score").notNull(),
    damageToChampions: integer("damage_to_champions").notNull(),
    itemIds: jsonb("item_ids").$type<number[]>().notNull(),
    perkIds: jsonb("perk_ids").$type<number[]>().notNull(),
    normalizationVersion: varchar("normalization_version", {
      length: 64,
    }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "normalized_match_participant_pk",
      columns: [table.matchId, table.participantId],
    }),
    uniqueIndex("normalized_match_participant_subject_uidx").on(
      table.matchId,
      table.subjectLookupHash,
    ),
    index("normalized_match_participant_cohort_idx").on(
      table.championId,
      table.role,
      table.win,
    ),
    index("normalized_match_participant_account_idx").on(
      table.riotAccountId,
      table.matchId,
    ),
    check(
      "normalized_match_participant_id_check",
      sql`${table.participantId} between 1 and 10`,
    ),
    check(
      "normalized_match_participant_subject_hash_check",
      sql`length(${table.subjectLookupHash}) = 64`,
    ),
    check(
      "normalized_match_participant_team_check",
      sql`${table.teamId} in (100, 200)`,
    ),
    check(
      "normalized_match_participant_values_check",
      sql`${table.championId} > 0 and ${table.kills} >= 0 and ${table.deaths} >= 0 and ${table.assists} >= 0 and ${table.creepScore} >= 0 and ${table.goldEarned} >= 0 and ${table.visionScore} >= 0 and ${table.damageToChampions} >= 0`,
    ),
  ],
);

export const normalizedTimelineEvents = pgTable(
  "normalized_timeline_event",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    matchId: uuid("match_id")
      .notNull()
      .references(() => normalizedMatches.id, { onDelete: "cascade" }),
    eventIndex: integer("event_index").notNull(),
    eventType: varchar("event_type", { length: 32 }).notNull(),
    timestampMs: integer("timestamp_ms").notNull(),
    actorParticipantId: smallint("actor_participant_id"),
    targetParticipantId: smallint("target_participant_id"),
    assistants: jsonb("assistants")
      .$type<StoredTimelineEventAssistants>()
      .notNull(),
    itemId: integer("item_id"),
    beforeItemId: integer("before_item_id"),
    afterItemId: integer("after_item_id"),
    teamId: smallint("team_id"),
    objectiveType: varchar("objective_type", { length: 64 }),
    normalizationVersion: varchar("normalization_version", {
      length: 64,
    }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("normalized_timeline_event_index_uidx").on(
      table.matchId,
      table.eventIndex,
    ),
    index("normalized_timeline_event_type_time_idx").on(
      table.matchId,
      table.eventType,
      table.timestampMs,
    ),
    check(
      "normalized_timeline_event_values_check",
      sql`${table.eventIndex} >= 0 and ${table.timestampMs} >= 0`,
    ),
    check(
      "normalized_timeline_event_actor_check",
      sql`${table.actorParticipantId} is null or ${table.actorParticipantId} between 1 and 10`,
    ),
    check(
      "normalized_timeline_event_target_check",
      sql`${table.targetParticipantId} is null or ${table.targetParticipantId} between 1 and 10`,
    ),
    check(
      "normalized_timeline_event_team_check",
      sql`${table.teamId} is null or ${table.teamId} in (100, 200)`,
    ),
  ],
);

export const normalizedItemPaths = pgTable(
  "normalized_item_path",
  {
    matchId: uuid("match_id")
      .notNull()
      .references(() => normalizedMatches.id, { onDelete: "cascade" }),
    participantId: smallint("participant_id").notNull(),
    purchases: jsonb("purchases")
      .$type<StoredParticipantPurchase[]>()
      .notNull(),
    normalizationVersion: varchar("normalization_version", {
      length: 64,
    }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "normalized_item_path_pk",
      columns: [table.matchId, table.participantId],
    }),
    check(
      "normalized_item_path_participant_check",
      sql`${table.participantId} between 1 and 10`,
    ),
  ],
);

export const championMasterySnapshots = pgTable(
  "champion_mastery_snapshot",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    platformAccountId: uuid("platform_account_id")
      .notNull()
      .references(() => riotPlatformAccounts.id, { onDelete: "cascade" }),
    sourceObjectId: uuid("source_object_id").references(
      () => sourceObjects.id,
      { onDelete: "set null" },
    ),
    championId: integer("champion_id").notNull(),
    championLevel: smallint("champion_level").notNull(),
    championPoints: integer("champion_points").notNull(),
    lastPlayedAt: utcTimestamp("last_played_at").notNull(),
    observedAt: utcTimestamp("observed_at").notNull(),
    sourceVersion: varchar("source_version", { length: 64 }).notNull(),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("champion_mastery_observation_uidx").on(
      table.platformAccountId,
      table.championId,
      table.observedAt,
    ),
    index("champion_mastery_current_idx").on(
      table.platformAccountId,
      table.observedAt,
    ),
    check(
      "champion_mastery_values_check",
      sql`${table.championId} > 0 and ${table.championLevel} >= 0 and ${table.championPoints} >= 0`,
    ),
  ],
);

export const championRoleAggregates = pgTable(
  "champion_role_aggregate",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    championId: integer("champion_id").notNull(),
    role: matchupRoleEnum("role").notNull(),
    platform: riotPlatformEnum("platform"),
    patchRange: varchar("patch_range", { length: 64 }).notNull(),
    rankBand: varchar("rank_band", { length: 32 }).notNull(),
    sampleSize: integer("sample_size").notNull(),
    wins: integer("wins").notNull(),
    metrics: jsonb("metrics")
      .$type<Record<string, StoredAggregateMetric>>()
      .notNull(),
    methodologyVersion: varchar("methodology_version", {
      length: 64,
    }).notNull(),
    sourceWatermark: varchar("source_watermark", { length: 128 }).notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
  },
  (table) => [
    uniqueIndex("champion_role_aggregate_cohort_uidx").on(
      table.championId,
      table.role,
      table.platform,
      table.patchRange,
      table.rankBand,
      table.methodologyVersion,
    ),
    index("champion_role_aggregate_lookup_idx").on(
      table.championId,
      table.role,
      table.generatedAt,
    ),
    check(
      "champion_role_aggregate_values_check",
      sql`${table.championId} > 0 and ${table.sampleSize} >= 0 and ${table.wins} >= 0 and ${table.wins} <= ${table.sampleSize}`,
    ),
  ],
);

export const matchupAggregates = pgTable(
  "matchup_aggregate",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    championId: integer("champion_id").notNull(),
    opponentChampionId: integer("opponent_champion_id").notNull(),
    role: matchupRoleEnum("role").notNull(),
    platform: riotPlatformEnum("platform"),
    patchRange: varchar("patch_range", { length: 64 }).notNull(),
    rankBand: varchar("rank_band", { length: 32 }).notNull(),
    sampleSize: integer("sample_size").notNull(),
    wins: integer("wins").notNull(),
    buildPaths: jsonb("build_paths")
      .$type<StoredParticipantPurchase[][]>()
      .notNull(),
    runePages: jsonb("rune_pages").$type<number[][]>().notNull(),
    methodologyVersion: varchar("methodology_version", {
      length: 64,
    }).notNull(),
    sourceWatermark: varchar("source_watermark", { length: 128 }).notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
  },
  (table) => [
    uniqueIndex("matchup_aggregate_cohort_uidx").on(
      table.championId,
      table.opponentChampionId,
      table.role,
      table.platform,
      table.patchRange,
      table.rankBand,
      table.methodologyVersion,
    ),
    index("matchup_aggregate_lookup_idx").on(
      table.championId,
      table.opponentChampionId,
      table.role,
      table.generatedAt,
    ),
    check(
      "matchup_aggregate_values_check",
      sql`${table.championId} > 0 and ${table.opponentChampionId} > 0 and ${table.championId} <> ${table.opponentChampionId} and ${table.sampleSize} >= 0 and ${table.wins} >= 0 and ${table.wins} <= ${table.sampleSize}`,
    ),
  ],
);

export const specialistProjections = pgTable(
  "specialist_projection",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    riotAccountId: uuid("riot_account_id")
      .notNull()
      .references(() => riotAccounts.id, { onDelete: "cascade" }),
    platform: riotPlatformEnum("platform").notNull(),
    championId: integer("champion_id").notNull(),
    role: matchupRoleEnum("role").notNull(),
    category: varchar("category", { length: 32 }).notNull(),
    scoreBasisPoints: integer("score_basis_points").notNull(),
    confidenceBasisPoints: integer("confidence_basis_points").notNull(),
    sampleSize: integer("sample_size").notNull(),
    scoreVersion: varchar("score_version", { length: 64 }).notNull(),
    methodologyVersion: varchar("methodology_version", {
      length: 64,
    }).notNull(),
    sourceWatermark: varchar("source_watermark", { length: 128 }).notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
  },
  (table) => [
    uniqueIndex("specialist_projection_version_uidx").on(
      table.riotAccountId,
      table.platform,
      table.championId,
      table.role,
      table.scoreVersion,
    ),
    index("specialist_projection_board_idx").on(
      table.platform,
      table.championId,
      table.role,
      table.scoreBasisPoints,
    ),
    check(
      "specialist_projection_values_check",
      sql`${table.championId} > 0 and ${table.scoreBasisPoints} between 0 and 10000 and ${table.confidenceBasisPoints} between 0 and 10000 and ${table.sampleSize} >= 0`,
    ),
    check(
      "specialist_projection_category_check",
      sql`${table.category} in ('pure_otp', 'otp', 'champion_main', 'verified_specialist', 'inactive')`,
    ),
  ],
);

export const jobRuns = pgTable(
  "job_run",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('sts_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    queue: jobQueueEnum("queue").notNull(),
    jobType: varchar("job_type", { length: 96 }).notNull(),
    idempotencyKey: varchar("idempotency_key", { length: 64 }).notNull(),
    trigger: varchar("trigger", { length: 32 }).notNull(),
    priority: smallint("priority").notNull(),
    subjectRef: varchar("subject_ref", { length: 128 }),
    sourceWindowStart: utcTimestamp("source_window_start"),
    sourceWindowEnd: utcTimestamp("source_window_end"),
    methodVersion: varchar("method_version", { length: 64 }).notNull(),
    sourceBudgetKey: varchar("source_budget_key", { length: 96 }),
    attempt: smallint("attempt").default(0).notNull(),
    maxAttempts: smallint("max_attempts").default(5).notNull(),
    status: jobRunStatusEnum("status").default("queued").notNull(),
    safeErrorCode: varchar("safe_error_code", { length: 64 }),
    errorFingerprint: varchar("error_fingerprint", { length: 64 }),
    queuedAt: utcTimestamp("queued_at").defaultNow().notNull(),
    availableAt: utcTimestamp("available_at").defaultNow().notNull(),
    startedAt: utcTimestamp("started_at"),
    leaseExpiresAt: utcTimestamp("lease_expires_at"),
    leaseTokenHash: varchar("lease_token_hash", { length: 64 }),
    dispatchAttempt: smallint("dispatch_attempt").default(0).notNull(),
    dispatchMaxAttempts: smallint("dispatch_max_attempts")
      .default(10)
      .notNull(),
    dispatchAvailableAt: utcTimestamp("dispatch_available_at")
      .defaultNow()
      .notNull(),
    dispatchLeaseExpiresAt: utcTimestamp("dispatch_lease_expires_at"),
    dispatchTokenHash: varchar("dispatch_token_hash", { length: 64 }),
    dispatchSafeErrorCode: varchar("dispatch_safe_error_code", { length: 64 }),
    dispatchErrorFingerprint: varchar("dispatch_error_fingerprint", {
      length: 64,
    }),
    dispatchedAt: utcTimestamp("dispatched_at"),
    bullJobId: varchar("bull_job_id", { length: 128 }),
    finishedAt: utcTimestamp("finished_at"),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("job_run_public_id_uidx").on(table.publicId),
    uniqueIndex("job_run_idempotency_key_uidx").on(table.idempotencyKey),
    index("job_run_queue_status_idx").on(
      table.queue,
      table.status,
      table.availableAt,
    ),
    index("job_run_subject_idx").on(table.subjectRef, table.jobType),
    index("job_run_dispatch_idx").on(
      table.queue,
      table.dispatchedAt,
      table.dispatchAvailableAt,
    ),
    check(
      "job_run_public_id_check",
      sql`${table.publicId} ~ '^sts_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "job_run_idempotency_key_check",
      sql`length(${table.idempotencyKey}) = 64`,
    ),
    check("job_run_priority_check", sql`${table.priority} between 1 and 100`),
    check("job_run_attempt_check", sql`${table.attempt} >= 0`),
    check("job_run_max_attempts_check", sql`${table.maxAttempts} > 0`),
    check(
      "job_run_attempt_bound_check",
      sql`${table.attempt} <= ${table.maxAttempts}`,
    ),
    check(
      "job_run_lease_state_check",
      sql`(
        (${table.status} = 'running' and ${table.leaseExpiresAt} is not null and length(${table.leaseTokenHash}) = 64)
        or
        (${table.status} <> 'running' and ${table.leaseExpiresAt} is null and ${table.leaseTokenHash} is null)
      )`,
    ),
    check(
      "job_run_dispatch_attempt_check",
      sql`${table.dispatchAttempt} >= 0 and ${table.dispatchAttempt} <= ${table.dispatchMaxAttempts} and ${table.dispatchMaxAttempts} > 0`,
    ),
    check(
      "job_run_dispatch_lease_check",
      sql`(
        (${table.dispatchLeaseExpiresAt} is null and ${table.dispatchTokenHash} is null)
        or
        (${table.dispatchLeaseExpiresAt} is not null and length(${table.dispatchTokenHash}) = 64)
      )`,
    ),
    check(
      "job_run_dispatch_receipt_check",
      sql`(
        (${table.dispatchedAt} is null and ${table.bullJobId} is null)
        or
        (${table.dispatchedAt} is not null and ${table.bullJobId} is not null and ${table.dispatchLeaseExpiresAt} is null and ${table.dispatchTokenHash} is null)
      )`,
    ),
    check(
      "job_run_source_window_check",
      sql`${table.sourceWindowEnd} is null or ${table.sourceWindowStart} is null or ${table.sourceWindowEnd} >= ${table.sourceWindowStart}`,
    ),
  ],
);

export const deadLetters = pgTable(
  "dead_letter",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('dlq_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    jobRunId: uuid("job_run_id")
      .notNull()
      .references(() => jobRuns.id, { onDelete: "cascade" }),
    terminalCategory: varchar("terminal_category", { length: 64 }).notNull(),
    attempts: smallint("attempts").notNull(),
    payloadObjectKey: text("payload_object_key"),
    safeErrorCode: varchar("safe_error_code", { length: 64 }).notNull(),
    errorFingerprint: varchar("error_fingerprint", { length: 64 }).notNull(),
    resolved: boolean("resolved").default(false).notNull(),
    resolvedAt: utcTimestamp("resolved_at"),
    replayJobRunId: uuid("replay_job_run_id").references(() => jobRuns.id, {
      onDelete: "set null",
    }),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("dead_letter_public_id_uidx").on(table.publicId),
    uniqueIndex("dead_letter_job_run_uidx").on(table.jobRunId),
    index("dead_letter_unresolved_idx").on(table.resolved, table.createdAt),
    check("dead_letter_attempts_check", sql`${table.attempts} > 0`),
    check(
      "dead_letter_public_id_check",
      sql`${table.publicId} ~ '^dlq_[A-Za-z0-9_-]{8,64}$'`,
    ),
    check(
      "dead_letter_error_fingerprint_check",
      sql`length(${table.errorFingerprint}) = 64`,
    ),
  ],
);

export const deletionRequests = pgTable(
  "deletion_request",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 68 })
      .default(sql`('drq_' || replace(gen_random_uuid()::text, '-', ''))`)
      .notNull(),
    requestSource: varchar("request_source", { length: 32 }).notNull(),
    subjectLookupHash: varchar("subject_lookup_hash", { length: 64 }).notNull(),
    verificationReference: varchar("verification_reference", { length: 128 }),
    status: deletionStatusEnum("status").default("requested").notNull(),
    requestedAt: utcTimestamp("requested_at").defaultNow().notNull(),
    completedAt: utcTimestamp("completed_at"),
    safeErrorCode: varchar("safe_error_code", { length: 64 }),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("deletion_request_public_id_uidx").on(table.publicId),
    uniqueIndex("deletion_request_subject_uidx").on(table.subjectLookupHash),
    index("deletion_request_status_idx").on(table.status, table.updatedAt),
    check(
      "deletion_request_subject_lookup_hash_check",
      sql`length(${table.subjectLookupHash}) = 64`,
    ),
    check(
      "deletion_request_public_id_check",
      sql`${table.publicId} ~ '^drq_[A-Za-z0-9_-]{8,64}$'`,
    ),
  ],
);

export const suppressionTombstones = pgTable(
  "suppression_tombstone",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    subjectTokenHash: varchar("subject_token_hash", { length: 64 }).notNull(),
    reasonClass: varchar("reason_class", { length: 32 }).notNull(),
    expiresAt: utcTimestamp("expires_at"),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("suppression_tombstone_subject_uidx").on(
      table.subjectTokenHash,
    ),
    index("suppression_tombstone_expiry_idx").on(table.expiresAt),
    check(
      "suppression_tombstone_subject_token_hash_check",
      sql`length(${table.subjectTokenHash}) = 64`,
    ),
  ],
);

export const projectionLineage = pgTable(
  "projection_lineage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectionType: varchar("projection_type", { length: 64 }).notNull(),
    projectionKeyHash: varchar("projection_key_hash", { length: 64 }).notNull(),
    methodVersion: varchar("method_version", { length: 64 }).notNull(),
    inputWatermark: varchar("input_watermark", { length: 128 }).notNull(),
    rebuildStatus: projectionRebuildStatusEnum("rebuild_status")
      .default("current")
      .notNull(),
    generatedAt: utcTimestamp("generated_at").notNull(),
    updatedAt: utcTimestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("projection_lineage_version_uidx").on(
      table.projectionType,
      table.projectionKeyHash,
      table.methodVersion,
    ),
    index("projection_lineage_rebuild_idx").on(
      table.rebuildStatus,
      table.updatedAt,
    ),
    check(
      "projection_lineage_projection_key_hash_check",
      sql`length(${table.projectionKeyHash}) = 64`,
    ),
  ],
);

export const auditLogs = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorType: varchar("actor_type", { length: 32 }).notNull(),
    actorRef: varchar("actor_ref", { length: 128 }),
    action: varchar("action", { length: 96 }).notNull(),
    targetType: varchar("target_type", { length: 64 }).notNull(),
    targetRef: varchar("target_ref", { length: 128 }),
    metadata:
      jsonb("metadata").$type<
        Record<string, string | number | boolean | null>
      >(),
    operationKey: varchar("operation_key", { length: 64 }),
    createdAt: utcTimestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("audit_log_operation_key_uidx").on(table.operationKey),
    index("audit_log_target_idx").on(
      table.targetType,
      table.targetRef,
      table.createdAt,
    ),
    check(
      "audit_log_operation_key_check",
      sql`${table.operationKey} is null or length(${table.operationKey}) = 64`,
    ),
  ],
);

export const databaseSchema = {
  accountPrivacyRequests,
  aiExplanations,
  analysisReports,
  applicationDevices,
  applicationUsers,
  auditLogs,
  authIdentities,
  authSessions,
  authVerificationTokens,
  benchmarkSnapshots,
  championMasterySnapshots,
  championRoleAggregates,
  deadLetters,
  deletionRequests,
  improvementGoals,
  jobRuns,
  matchupAggregates,
  normalizedItemPaths,
  normalizedMatches,
  normalizedMatchParticipants,
  normalizedTimelineEvents,
  performanceScoreSnapshots,
  projectionLineage,
  rankSnapshots,
  riotAccounts,
  riotPlatformAccounts,
  roleGrants,
  savedMatchups,
  sourceObjects,
  specialistProjections,
  structuredFindings,
  suppressionTombstones,
  userPreferences,
  userRiotAccountLinks,
  weeklySummaries,
};
