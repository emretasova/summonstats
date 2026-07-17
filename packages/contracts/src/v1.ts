import { type Static, Type } from "@sinclair/typebox";

export const PlatformSchema = Type.Union([
  Type.Literal("BR1"),
  Type.Literal("EUN1"),
  Type.Literal("EUW1"),
  Type.Literal("JP1"),
  Type.Literal("KR"),
  Type.Literal("LA1"),
  Type.Literal("LA2"),
  Type.Literal("NA1"),
  Type.Literal("OC1"),
  Type.Literal("TR1"),
  Type.Literal("RU"),
  Type.Literal("PH2"),
  Type.Literal("SG2"),
  Type.Literal("TH2"),
  Type.Literal("TW2"),
  Type.Literal("VN2"),
]);

export const ApiFieldErrorSchema = Type.Object(
  {
    field: Type.String(),
    messageKey: Type.String(),
  },
  { additionalProperties: false },
);

export const ErrorEnvelopeSchema = Type.Object(
  {
    code: Type.String(),
    messageKey: Type.String(),
    requestId: Type.String(),
    retryAfterSeconds: Type.Optional(Type.Integer({ minimum: 0 })),
    fieldErrors: Type.Optional(Type.Array(ApiFieldErrorSchema)),
  },
  { additionalProperties: false },
);

export const SystemHealthSchema = Type.Object(
  {
    status: Type.Literal("ok"),
    service: Type.Literal("api"),
    dataMode: Type.Union([
      Type.Literal("disabled"),
      Type.Literal("local_development"),
    ]),
  },
  { additionalProperties: false },
);

export const RoutingSummarySchema = Type.Object(
  {
    supportedPlatforms: Type.Array(PlatformSchema),
    waveOnePlatforms: Type.Array(PlatformSchema),
    regionalClusters: Type.Array(
      Type.Union([
        Type.Literal("AMERICAS"),
        Type.Literal("ASIA"),
        Type.Literal("EUROPE"),
        Type.Literal("SEA"),
      ]),
    ),
  },
  { additionalProperties: false },
);

export const CompanionCapabilitySchema = Type.Object(
  {
    version: Type.Literal("companion-capability-v1.0.0"),
    policyVersion: Type.Literal("companion-policy-v1.0.0"),
    state: Type.Literal("disabled_pending_riot_review"),
    reviewFixtureAvailable: Type.Literal(true),
    localGameClientEnabled: Type.Literal(false),
    relayEnabled: Type.Literal(false),
    pairingEnabled: Type.Literal(false),
    tauriDistributionEnabled: Type.Literal(false),
    proposedLocalEndpoints: Type.Tuple([
      Type.Literal("/liveclientdata/gamestats"),
      Type.Literal("/liveclientdata/activeplayer"),
    ]),
    pollIntervalMs: Type.Literal(1000),
    transientRetentionSeconds: Type.Literal(600),
  },
  { additionalProperties: false },
);

export const ExpansionCapabilitiesSchema = Type.Object(
  {
    version: Type.Literal("expansion-capability-v1.0.0"),
    regionExpansion: Type.Object(
      {
        state: Type.Literal("configured_disabled"),
        platforms: Type.Array(
          Type.Object(
            {
              platform: PlatformSchema,
              cluster: Type.Union([
                Type.Literal("AMERICAS"),
                Type.Literal("EUROPE"),
                Type.Literal("ASIA"),
                Type.Literal("SEA"),
              ]),
              wave: Type.Union([
                Type.Literal("wave1"),
                Type.Literal("wave2"),
                Type.Literal("wave3"),
              ]),
              state: Type.Literal("configured_disabled"),
            },
            { additionalProperties: false },
          ),
          { minItems: 16, maxItems: 16 },
        ),
      },
      { additionalProperties: false },
    ),
    verifiedProfiles: Type.Object(
      {
        state: Type.Literal("disabled_pending_riot_review"),
        manualOnly: Type.Literal(true),
      },
      { additionalProperties: false },
    ),
    monetization: Type.Object(
      {
        state: Type.Literal("disabled_pending_approval"),
        freeTierRequired: Type.Literal(true),
        tiers: Type.Array(
          Type.Object(
            {
              tier: Type.Union([Type.Literal("free"), Type.Literal("plus")]),
              availability: Type.Union([
                Type.Literal("planned_free"),
                Type.Literal("disabled_pending_approval"),
              ]),
              features: Type.Array(
                Type.String({ minLength: 1, maxLength: 64 }),
                {
                  minItems: 1,
                  maxItems: 16,
                },
              ),
            },
            { additionalProperties: false },
          ),
          { minItems: 2, maxItems: 2 },
        ),
      },
      { additionalProperties: false },
    ),
    analyticsStore: Type.Object(
      {
        state: Type.Literal("deferred_pending_measurements"),
        currentStore: Type.Literal("postgresql"),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

export const OpaquePlayerIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^ply_[A-Za-z0-9_-]+$",
});

export const RefreshStatusIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^sts_[A-Za-z0-9_-]+$",
});

export const OpaqueApplicationUserIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^usr_[A-Za-z0-9_-]+$",
});

export const OpaquePrivacyRequestIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^prq_[A-Za-z0-9_-]+$",
});

export const OpaqueApplicationDeviceIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^dev_[A-Za-z0-9_-]+$",
});

export const OpaqueAnalysisReportIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^rpt_[A-Za-z0-9_-]+$",
});

export const OpaquePerformanceScoreIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^psc_[A-Za-z0-9_-]+$",
});

export const OpaqueImprovementGoalIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^gol_[A-Za-z0-9_-]+$",
});

export const OpaqueWeeklySummaryIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^wsm_[A-Za-z0-9_-]+$",
});

export const OpaqueStructuredFindingIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^fnd_[A-Za-z0-9_-]+$",
});

export const OpaqueAiExplanationIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^aix_[A-Za-z0-9_-]+$",
});

export const OpaqueMatchIdSchema = Type.String({
  minLength: 12,
  maxLength: 68,
  pattern: "^mat_[A-Za-z0-9_-]+$",
});

export const PlayerResolveRequestSchema = Type.Object(
  {
    platform: PlatformSchema,
    gameName: Type.String({
      minLength: 3,
      maxLength: 16,
      pattern: "^[^#]+$",
    }),
    tagLine: Type.String({
      minLength: 3,
      maxLength: 5,
      pattern: "^[^#]+$",
    }),
  },
  { additionalProperties: false },
);

export const PlayerResolveAcceptedSchema = Type.Object(
  {
    statusId: RefreshStatusIdSchema,
    state: Type.Literal("queued"),
    requestedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const PlayerIdParamsSchema = Type.Object(
  { playerId: OpaquePlayerIdSchema },
  { additionalProperties: false },
);

export const RefreshJobParamsSchema = Type.Object(
  { statusId: RefreshStatusIdSchema },
  { additionalProperties: false },
);

export const SourceFreshnessSchema = Type.Object(
  {
    state: Type.Union([
      Type.Literal("fresh"),
      Type.Literal("stale"),
      Type.Literal("pending"),
      Type.Literal("unavailable"),
      Type.Literal("disabled"),
    ]),
    observedAt: Type.Optional(Type.String({ format: "date-time" })),
    staleAt: Type.Optional(Type.String({ format: "date-time" })),
  },
  { additionalProperties: false },
);

export const PlayerOfficialRankSchema = Type.Object(
  {
    queue: Type.Literal("RANKED_SOLO_5x5"),
    tier: Type.Union([
      Type.Literal("IRON"),
      Type.Literal("BRONZE"),
      Type.Literal("SILVER"),
      Type.Literal("GOLD"),
      Type.Literal("PLATINUM"),
      Type.Literal("EMERALD"),
      Type.Literal("DIAMOND"),
      Type.Literal("MASTER"),
      Type.Literal("GRANDMASTER"),
      Type.Literal("CHALLENGER"),
    ]),
    division: Type.Optional(
      Type.Union([
        Type.Literal("I"),
        Type.Literal("II"),
        Type.Literal("III"),
        Type.Literal("IV"),
      ]),
    ),
    leaguePoints: Type.Integer({ minimum: 0 }),
    wins: Type.Integer({ minimum: 0 }),
    losses: Type.Integer({ minimum: 0 }),
  },
  { additionalProperties: false },
);

export const PlayerSummarySchema = Type.Object(
  {
    playerId: OpaquePlayerIdSchema,
    platform: PlatformSchema,
    currentRiotId: Type.Object(
      {
        gameName: Type.String({ minLength: 3, maxLength: 16 }),
        tagLine: Type.String({ minLength: 3, maxLength: 5 }),
      },
      { additionalProperties: false },
    ),
    summonerLevel: Type.Integer({ minimum: 0 }),
    profileIconId: Type.Optional(Type.Integer({ minimum: 0 })),
    officialRank: Type.Optional(PlayerOfficialRankSchema),
    responseState: Type.Union([
      Type.Literal("fresh"),
      Type.Literal("stale"),
      Type.Literal("refreshing"),
    ]),
    freshness: Type.Object(
      {
        identity: SourceFreshnessSchema,
        rank: SourceFreshnessSchema,
        mastery: SourceFreshnessSchema,
        matches: SourceFreshnessSchema,
        aggregates: SourceFreshnessSchema,
      },
      { additionalProperties: false },
    ),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String()),
  },
  { additionalProperties: false },
);

export const RefreshJobStatusSchema = Type.Object(
  {
    statusId: RefreshStatusIdSchema,
    state: Type.Union([
      Type.Literal("queued"),
      Type.Literal("running"),
      Type.Literal("succeeded"),
      Type.Literal("failed"),
      Type.Literal("expired"),
    ]),
    submittedAt: Type.String({ format: "date-time" }),
    updatedAt: Type.String({ format: "date-time" }),
    resourceId: Type.Optional(OpaquePlayerIdSchema),
    retryAfterSeconds: Type.Optional(Type.Integer({ minimum: 0 })),
    error: Type.Optional(
      Type.Object(
        {
          code: Type.String(),
          messageKey: Type.String(),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

export const PublicMetricEnvelopeSchema = Type.Object(
  {
    value: Type.Number(),
    sampleSize: Type.Integer({ minimum: 0 }),
    cohort: Type.Object(
      {
        championId: Type.Optional(Type.Integer({ minimum: 1 })),
        role: Type.Optional(
          Type.Union([
            Type.Literal("TOP"),
            Type.Literal("JUNGLE"),
            Type.Literal("MIDDLE"),
            Type.Literal("BOTTOM"),
            Type.Literal("UTILITY"),
          ]),
        ),
        rankBand: Type.String({ minLength: 1, maxLength: 32 }),
        patchRange: Type.Array(Type.String({ minLength: 1, maxLength: 32 }), {
          minItems: 1,
          maxItems: 8,
        }),
        regions: Type.Array(PlatformSchema, {
          minItems: 0,
          maxItems: 16,
          uniqueItems: true,
        }),
      },
      { additionalProperties: false },
    ),
    confidence: Type.Number({ minimum: 0, maximum: 1 }),
    methodologyVersion: Type.String({ minLength: 1, maxLength: 64 }),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

export const MatchSummarySchema = Type.Object(
  {
    matchId: OpaqueMatchIdSchema,
    platform: PlatformSchema,
    queueId: Type.Literal(420),
    gameVersion: Type.String({ minLength: 1, maxLength: 64 }),
    dataDragonVersion: Type.Optional(
      Type.String({ minLength: 1, maxLength: 32 }),
    ),
    startedAt: Type.String({ format: "date-time" }),
    durationSeconds: Type.Integer({ minimum: 1 }),
    championId: Type.Integer({ minimum: 1 }),
    role: Type.Union([
      Type.Literal("TOP"),
      Type.Literal("JUNGLE"),
      Type.Literal("MIDDLE"),
      Type.Literal("BOTTOM"),
      Type.Literal("UTILITY"),
      Type.Literal("UNKNOWN"),
    ]),
    win: Type.Boolean(),
    kills: Type.Integer({ minimum: 0 }),
    deaths: Type.Integer({ minimum: 0 }),
    assists: Type.Integer({ minimum: 0 }),
    creepScore: Type.Integer({ minimum: 0 }),
    itemIds: Type.Array(Type.Integer({ minimum: 1 }), { maxItems: 7 }),
  },
  { additionalProperties: false },
);

export const PlayerMatchListSchema = Type.Object(
  {
    playerId: OpaquePlayerIdSchema,
    items: Type.Array(MatchSummarySchema, { maxItems: 100 }),
    nextCursor: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    responseState: Type.Union([
      Type.Literal("fresh"),
      Type.Literal("stale"),
      Type.Literal("refreshing"),
    ]),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

export const PlayerMatchListParamsSchema = Type.Object(
  { playerId: OpaquePlayerIdSchema },
  { additionalProperties: false },
);

export const CursorQuerySchema = Type.Object(
  {
    cursor: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    count: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  },
  { additionalProperties: false },
);

export const MatchParamsSchema = Type.Object(
  { matchId: OpaqueMatchIdSchema },
  { additionalProperties: false },
);

export const MatchParticipantSchema = Type.Object(
  {
    participantId: Type.Integer({ minimum: 1, maximum: 10 }),
    playerId: Type.Optional(OpaquePlayerIdSchema),
    teamId: Type.Union([Type.Literal(100), Type.Literal(200)]),
    championId: Type.Integer({ minimum: 1 }),
    role: Type.Union([
      Type.Literal("TOP"),
      Type.Literal("JUNGLE"),
      Type.Literal("MIDDLE"),
      Type.Literal("BOTTOM"),
      Type.Literal("UTILITY"),
      Type.Literal("UNKNOWN"),
    ]),
    win: Type.Boolean(),
    kills: Type.Integer({ minimum: 0 }),
    deaths: Type.Integer({ minimum: 0 }),
    assists: Type.Integer({ minimum: 0 }),
    creepScore: Type.Integer({ minimum: 0 }),
    goldEarned: Type.Integer({ minimum: 0 }),
    visionScore: Type.Integer({ minimum: 0 }),
    damageToChampions: Type.Integer({ minimum: 0 }),
    itemIds: Type.Array(Type.Integer({ minimum: 1 }), { maxItems: 7 }),
    perkIds: Type.Array(Type.Integer({ minimum: 1 }), { maxItems: 16 }),
    purchasePath: Type.Array(
      Type.Object(
        {
          timestampMs: Type.Integer({ minimum: 0 }),
          itemId: Type.Integer({ minimum: 1 }),
        },
        { additionalProperties: false },
      ),
      { maxItems: 64 },
    ),
  },
  { additionalProperties: false },
);

export const PublicFindingSchema = Type.Object(
  {
    findingId: OpaqueStructuredFindingIdSchema,
    type: Type.String({ minLength: 1, maxLength: 64 }),
    severity: Type.Union([
      Type.Literal("positive"),
      Type.Literal("neutral"),
      Type.Literal("attention"),
    ]),
    occurredAt: Type.String({ format: "date-time" }),
    evidence: Type.Array(
      Type.Object(
        {
          labelKey: Type.String({ minLength: 1, maxLength: 128 }),
          value: Type.Union([Type.String(), Type.Number(), Type.Boolean()]),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 12 },
    ),
    sampleSize: Type.Integer({ minimum: 1 }),
    confidence: Type.Number({ minimum: 0, maximum: 1 }),
    repeatCount: Type.Integer({ minimum: 1 }),
    suggestedActionKey: Type.String({ minLength: 1, maxLength: 128 }),
    ruleVersion: Type.String({ minLength: 1, maxLength: 64 }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      minItems: 1,
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

export const MatchDetailSchema = Type.Object(
  {
    matchId: OpaqueMatchIdSchema,
    platform: PlatformSchema,
    queueId: Type.Literal(420),
    gameVersion: Type.String({ minLength: 1, maxLength: 64 }),
    dataDragonVersion: Type.Optional(
      Type.String({ minLength: 1, maxLength: 32 }),
    ),
    startedAt: Type.String({ format: "date-time" }),
    endedAt: Type.String({ format: "date-time" }),
    durationSeconds: Type.Integer({ minimum: 1 }),
    participants: Type.Array(MatchParticipantSchema, {
      minItems: 10,
      maxItems: 10,
    }),
    findings: Type.Array(PublicFindingSchema, { maxItems: 32 }),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

const PublicRoleSchema = Type.Union([
  Type.Literal("TOP"),
  Type.Literal("JUNGLE"),
  Type.Literal("MIDDLE"),
  Type.Literal("BOTTOM"),
  Type.Literal("UTILITY"),
]);

export const ChampionRoleParamsSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    role: PublicRoleSchema,
  },
  { additionalProperties: false },
);

export const ChampionRoleStatisticsSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    role: PublicRoleSchema,
    matches: Type.Integer({ minimum: 0 }),
    winRate: PublicMetricEnvelopeSchema,
    averageKda: PublicMetricEnvelopeSchema,
    averageCreepScorePerMinute: PublicMetricEnvelopeSchema,
    averageGoldPerMinute: PublicMetricEnvelopeSchema,
    responseState: Type.Union([
      Type.Literal("fresh"),
      Type.Literal("stale"),
      Type.Literal("insufficient_sample"),
    ]),
  },
  { additionalProperties: false },
);

export const MatchupParamsSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    opponentChampionId: Type.Integer({ minimum: 1 }),
    role: PublicRoleSchema,
  },
  { additionalProperties: false },
);

export const MatchupAggregateSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    opponentChampionId: Type.Integer({ minimum: 1 }),
    role: PublicRoleSchema,
    winRate: PublicMetricEnvelopeSchema,
    buildPaths: Type.Array(
      Type.Object(
        {
          itemIds: Type.Array(Type.Integer({ minimum: 1 }), {
            minItems: 1,
            maxItems: 8,
          }),
          sampleSize: Type.Integer({ minimum: 1 }),
          observedWinRate: Type.Number({ minimum: 0, maximum: 1 }),
          limitations: Type.Array(Type.String({ maxLength: 240 }), {
            minItems: 1,
            maxItems: 8,
          }),
        },
        { additionalProperties: false },
      ),
      { maxItems: 12 },
    ),
    runePages: Type.Array(
      Type.Object(
        {
          perkIds: Type.Array(Type.Integer({ minimum: 1 }), {
            minItems: 1,
            maxItems: 16,
          }),
          sampleSize: Type.Integer({ minimum: 1 }),
          observedWinRate: Type.Number({ minimum: 0, maximum: 1 }),
        },
        { additionalProperties: false },
      ),
      { maxItems: 12 },
    ),
    responseState: Type.Union([
      Type.Literal("fresh"),
      Type.Literal("stale"),
      Type.Literal("insufficient_sample"),
    ]),
  },
  { additionalProperties: false },
);

export const SpecialistBoardQuerySchema = Type.Object(
  {
    championId: Type.Optional(Type.Integer({ minimum: 1 })),
    role: Type.Optional(PublicRoleSchema),
    platform: Type.Optional(PlatformSchema),
    cursor: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    count: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  },
  { additionalProperties: false },
);

export const SpecialistEntrySchema = Type.Object(
  {
    playerId: OpaquePlayerIdSchema,
    platform: PlatformSchema,
    currentRiotId: Type.Object(
      {
        gameName: Type.String({ minLength: 3, maxLength: 127 }),
        tagLine: Type.String({ minLength: 3, maxLength: 32 }),
      },
      { additionalProperties: false },
    ),
    championId: Type.Integer({ minimum: 1 }),
    role: PublicRoleSchema,
    category: Type.Union([
      Type.Literal("pure_otp"),
      Type.Literal("otp"),
      Type.Literal("champion_main"),
      Type.Literal("verified_specialist"),
      Type.Literal("inactive"),
    ]),
    specialistScore: Type.Number({ minimum: 0, maximum: 100 }),
    confidence: Type.Number({ minimum: 0, maximum: 1 }),
    sampleSize: Type.Integer({ minimum: 0 }),
    officialRank: Type.Optional(PlayerOfficialRankSchema),
    scoreVersion: Type.String({ minLength: 1, maxLength: 64 }),
    methodologyVersion: Type.String({ minLength: 1, maxLength: 64 }),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      minItems: 1,
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

export const SpecialistBoardSchema = Type.Object(
  {
    items: Type.Array(SpecialistEntrySchema, { maxItems: 100 }),
    nextCursor: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      minItems: 1,
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

export const SpecialistParamsSchema = Type.Object(
  { playerId: OpaquePlayerIdSchema },
  { additionalProperties: false },
);

export const SpecialistProfileSchema = Type.Object(
  {
    specialist: SpecialistEntrySchema,
    championStatistics: ChampionRoleStatisticsSchema,
    recentMatches: Type.Array(MatchSummarySchema, { maxItems: 20 }),
  },
  { additionalProperties: false },
);

export const PlayerRefreshAcceptedSchema = Type.Object(
  {
    statusId: RefreshStatusIdSchema,
    state: Type.Literal("queued"),
    requestedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const AccountPreferencesSchema = Type.Object(
  {
    locale: Type.Union([Type.Literal("en"), Type.Literal("tr")]),
    timezone: Type.String({ minLength: 1, maxLength: 64 }),
    analyticsConsent: Type.Boolean(),
    productEmailConsent: Type.Boolean(),
  },
  { additionalProperties: false },
);

export const AccountPreferencesPatchSchema = Type.Partial(
  AccountPreferencesSchema,
  {
    additionalProperties: false,
    minProperties: 1,
  },
);

export const AccountSelfSchema = Type.Object(
  {
    userId: OpaqueApplicationUserIdSchema,
    email: Type.String({ format: "email", maxLength: 320 }),
    emailVerified: Type.Boolean(),
    lifecycleState: Type.Union([
      Type.Literal("active"),
      Type.Literal("deletion_requested"),
    ]),
    preferences: AccountPreferencesSchema,
    capabilities: Type.Object(
      {
        savedContent: Type.Literal(true),
        privacyExport: Type.Literal(true),
        accountDeletion: Type.Literal(true),
        riotOwnership: Type.Literal("disabled_pending_riot_approval"),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

export const AccountPrivacyRequestSchema = Type.Object(
  {
    requestType: Type.Union([Type.Literal("export"), Type.Literal("delete")]),
  },
  { additionalProperties: false },
);

export const AccountPrivacyRequestAcceptedSchema = Type.Object(
  {
    requestId: OpaquePrivacyRequestIdSchema,
    requestType: Type.Union([Type.Literal("export"), Type.Literal("delete")]),
    state: Type.Literal("requested"),
    requestedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const AccountPrivacyRequestParamsSchema = Type.Object(
  { requestId: OpaquePrivacyRequestIdSchema },
  { additionalProperties: false },
);

export const AccountExportDownloadSchema = Type.String({ format: "binary" });

export const AdminPrivacyDeadLetterParamsSchema = Type.Object(
  {
    deadLetterId: Type.String({
      pattern: "^dlq_[A-Za-z0-9_-]{8,64}$",
      minLength: 12,
      maxLength: 68,
    }),
  },
  { additionalProperties: false },
);

export const AdminPrivacyDeadLetterReplayRequestSchema = Type.Object(
  { reason: Type.Literal("operator_retry_after_fix") },
  { additionalProperties: false },
);

export const AdminPrivacyDeadLetterReplayAcceptedSchema = Type.Object(
  {
    deadLetterId: Type.String({ pattern: "^dlq_[A-Za-z0-9_-]{8,64}$" }),
    requestId: OpaquePrivacyRequestIdSchema,
    state: Type.Literal("queued"),
  },
  { additionalProperties: false },
);

export const RiotOwnershipCapabilitySchema = Type.Object(
  {
    state: Type.Literal("disabled_pending_riot_approval"),
    ownershipClaimsAllowed: Type.Literal(false),
    providerConfigured: Type.Literal(false),
  },
  { additionalProperties: false },
);

export const AccountLogoutRequestSchema = Type.Object(
  {},
  { additionalProperties: false },
);

export const AccountDeviceSchema = Type.Object(
  {
    deviceId: OpaqueApplicationDeviceIdSchema,
    displayName: Type.String({ minLength: 1, maxLength: 120 }),
    createdAt: Type.String({ format: "date-time" }),
    lastSeenAt: Type.Union([Type.String({ format: "date-time" }), Type.Null()]),
  },
  { additionalProperties: false },
);

export const AccountDeviceListSchema = Type.Object(
  { items: Type.Array(AccountDeviceSchema, { maxItems: 100 }) },
  { additionalProperties: false },
);

export const AccountDeviceParamsSchema = Type.Object(
  { deviceId: OpaqueApplicationDeviceIdSchema },
  { additionalProperties: false },
);

export const IdempotencyHeadersSchema = Type.Object({
  "idempotency-key": Type.String({
    minLength: 16,
    maxLength: 128,
    pattern: "^[A-Za-z0-9._~-]+$",
  }),
});

export const SavedPlayerRelationshipSchema = Type.Union([
  Type.Literal("saved"),
  Type.Literal("followed"),
]);

export const SavedPlayerSchema = Type.Object(
  {
    playerId: OpaquePlayerIdSchema,
    currentRiotId: Type.Object(
      {
        gameName: Type.String({ minLength: 1, maxLength: 127 }),
        tagLine: Type.String({ minLength: 1, maxLength: 32 }),
      },
      { additionalProperties: false },
    ),
    platforms: Type.Array(PlatformSchema, { maxItems: 16, uniqueItems: true }),
    relationship: SavedPlayerRelationshipSchema,
    savedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const SavedPlayerListSchema = Type.Object(
  { items: Type.Array(SavedPlayerSchema, { maxItems: 500 }) },
  { additionalProperties: false },
);

export const SavePlayerRequestSchema = Type.Object(
  { relationship: SavedPlayerRelationshipSchema },
  { additionalProperties: false },
);

export const SavedMatchupRoleSchema = Type.Union([
  Type.Literal("TOP"),
  Type.Literal("JUNGLE"),
  Type.Literal("MIDDLE"),
  Type.Literal("BOTTOM"),
  Type.Literal("UTILITY"),
]);

export const SaveMatchupRequestSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    opponentChampionId: Type.Integer({ minimum: 1 }),
    role: SavedMatchupRoleSchema,
  },
  { additionalProperties: false },
);

export const SavedMatchupSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    opponentChampionId: Type.Integer({ minimum: 1 }),
    role: SavedMatchupRoleSchema,
    savedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const SavedMatchupListSchema = Type.Object(
  { items: Type.Array(SavedMatchupSchema, { maxItems: 500 }) },
  { additionalProperties: false },
);

export const SavedMatchupParamsSchema = Type.Object(
  {
    championId: Type.Integer({ minimum: 1 }),
    opponentChampionId: Type.Integer({ minimum: 1 }),
    role: SavedMatchupRoleSchema,
  },
  { additionalProperties: false },
);

export const PerformanceCategorySchema = Type.Union([
  Type.Literal("lane_execution"),
  Type.Literal("resource_efficiency"),
  Type.Literal("combat_impact"),
  Type.Literal("map_objective_impact"),
  Type.Literal("vision_information"),
  Type.Literal("decision_consistency"),
]);

export const PerformanceCategoryScoreSchema = Type.Object(
  {
    category: PerformanceCategorySchema,
    score: Type.Number({ minimum: 0, maximum: 100 }),
    baseWeight: Type.Number({ minimum: 0, maximum: 1 }),
    appliedWeight: Type.Number({ minimum: 0, maximum: 1 }),
    evidenceCount: Type.Integer({ minimum: 1 }),
    confidence: Type.Number({ minimum: 0, maximum: 1 }),
    minimumEffectiveSample: Type.Integer({ minimum: 500 }),
  },
  { additionalProperties: false },
);

export const PersonalAnalysisScoreSchema = Type.Union([
  Type.Object(
    {
      scoreId: OpaquePerformanceScoreIdSchema,
      reportId: OpaqueAnalysisReportIdSchema,
      visibility: Type.Literal("private"),
      sourceWindowMatches: Type.Union([
        Type.Literal(10),
        Type.Literal(20),
        Type.Literal(50),
      ]),
      methodologyVersion: Type.String({ minLength: 1, maxLength: 64 }),
      generatedAt: Type.String({ format: "date-time" }),
      state: Type.Literal("computed"),
      score: Type.Number({ minimum: 0, maximum: 100 }),
      confidence: Type.Union([
        Type.Literal("low"),
        Type.Literal("medium"),
        Type.Literal("high"),
      ]),
      confidenceValue: Type.Number({ minimum: 0, maximum: 1 }),
      availableWeight: Type.Number({ minimum: 0, maximum: 1 }),
      categories: Type.Array(PerformanceCategoryScoreSchema, {
        minItems: 4,
        maxItems: 6,
      }),
      limitations: Type.Array(Type.String(), { minItems: 1, maxItems: 16 }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      scoreId: OpaquePerformanceScoreIdSchema,
      reportId: OpaqueAnalysisReportIdSchema,
      visibility: Type.Literal("private"),
      sourceWindowMatches: Type.Union([
        Type.Literal(10),
        Type.Literal(20),
        Type.Literal(50),
      ]),
      methodologyVersion: Type.String({ minLength: 1, maxLength: 64 }),
      generatedAt: Type.String({ format: "date-time" }),
      state: Type.Literal("suppressed"),
      reason: Type.Union([
        Type.Literal("insufficient_categories"),
        Type.Literal("excessive_missing_weight"),
        Type.Literal("invalid_source_window"),
      ]),
    },
    { additionalProperties: false },
  ),
]);

export const ImprovementGoalSchema = Type.Object(
  {
    goalId: OpaqueImprovementGoalIdSchema,
    playerId: OpaquePlayerIdSchema,
    category: PerformanceCategorySchema,
    direction: Type.Union([Type.Literal("at_least"), Type.Literal("at_most")]),
    targetValue: Type.Number({ minimum: 0, maximum: 100 }),
    windowMatches: Type.Union([
      Type.Literal(10),
      Type.Literal(20),
      Type.Literal(50),
    ]),
    minimumSnapshots: Type.Integer({ minimum: 2, maximum: 50 }),
    status: Type.Union([
      Type.Literal("active"),
      Type.Literal("achieved"),
      Type.Literal("paused"),
      Type.Literal("archived"),
    ]),
    currentValue: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    createdAt: Type.String({ format: "date-time" }),
    updatedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const CreateImprovementGoalRequestSchema = Type.Object(
  {
    playerId: OpaquePlayerIdSchema,
    category: PerformanceCategorySchema,
    direction: Type.Union([Type.Literal("at_least"), Type.Literal("at_most")]),
    targetValue: Type.Number({ minimum: 0, maximum: 100 }),
    windowMatches: Type.Union([
      Type.Literal(10),
      Type.Literal(20),
      Type.Literal(50),
    ]),
    minimumSnapshots: Type.Integer({ minimum: 2, maximum: 50 }),
    sourceFindingIds: Type.Array(
      Type.String({ pattern: "^fnd_[A-Za-z0-9_-]{8,64}$" }),
      {
        maxItems: 20,
        uniqueItems: true,
      },
    ),
  },
  { additionalProperties: false },
);

export const ImprovementGoalParamsSchema = Type.Object(
  { goalId: OpaqueImprovementGoalIdSchema },
  { additionalProperties: false },
);

export const UpdateImprovementGoalRequestSchema = Type.Object(
  {
    status: Type.Union([
      Type.Literal("active"),
      Type.Literal("paused"),
      Type.Literal("archived"),
    ]),
  },
  { additionalProperties: false },
);

export const ScoreTrendSchema = Type.Union([
  Type.Object(
    {
      state: Type.Literal("computed"),
      direction: Type.Union([
        Type.Literal("improving"),
        Type.Literal("stable"),
        Type.Literal("declining"),
      ]),
      slopePerMatch: Type.Number(),
      mean: Type.Number({ minimum: 0, maximum: 100 }),
      sampleCount: Type.Integer({ minimum: 4 }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      state: Type.Literal("insufficient_data"),
      sampleCount: Type.Integer({ minimum: 0 }),
      minimumSamples: Type.Integer({ minimum: 2 }),
    },
    { additionalProperties: false },
  ),
]);

export const PersonalAnalysisFindingSchema = Type.Object(
  {
    findingId: OpaqueStructuredFindingIdSchema,
    reportId: OpaqueAnalysisReportIdSchema,
    matchId: OpaqueMatchIdSchema,
    ruleId: Type.String({ minLength: 1, maxLength: 96 }),
    ruleVersion: Type.String({ minLength: 1, maxLength: 64 }),
    category: PerformanceCategorySchema,
    severity: Type.Union([
      Type.Literal("positive"),
      Type.Literal("neutral"),
      Type.Literal("attention"),
    ]),
    occurredAt: Type.String({ format: "date-time" }),
    evidence: Type.Array(
      Type.Object(
        {
          factId: Type.String({ minLength: 1, maxLength: 128 }),
          labelKey: Type.String({ minLength: 1, maxLength: 128 }),
          value: Type.Union([Type.Number(), Type.String(), Type.Boolean()]),
          unit: Type.Optional(Type.String({ maxLength: 32 })),
          reliability: Type.Union([
            Type.Literal("reliable"),
            Type.Literal("partial"),
            Type.Literal("approximate"),
          ]),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 32 },
    ),
    sampleSize: Type.Optional(Type.Integer({ minimum: 1 })),
    percentile: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    confidenceValue: Type.Number({ minimum: 0, maximum: 1 }),
    suggestedActionKey: Type.Optional(
      Type.String({ minLength: 1, maxLength: 96 }),
    ),
    benchmarkVersion: Type.Optional(
      Type.String({ minLength: 1, maxLength: 64 }),
    ),
    limitations: Type.Array(Type.String(), { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export const AiExplanationFallbackReasonSchema = Type.Union([
  Type.Literal("provider_unavailable"),
  Type.Literal("provider_timeout"),
  Type.Literal("provider_error"),
  Type.Literal("invalid_response"),
  Type.Literal("cost_denied"),
]);

export const AiExplanationBlockSchema = Type.Object(
  {
    findingId: OpaqueStructuredFindingIdSchema,
    title: Type.String({ minLength: 1, maxLength: 120 }),
    explanation: Type.String({ minLength: 1, maxLength: 800 }),
    evidenceFactIds: Type.Array(Type.String({ minLength: 1, maxLength: 128 }), {
      minItems: 1,
      maxItems: 8,
      uniqueItems: true,
    }),
    uncertainty: Type.String({ minLength: 1, maxLength: 240 }),
    actionId: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  },
  { additionalProperties: false },
);

const AiExplanationBaseSchema = Type.Object(
  {
    explanationId: OpaqueAiExplanationIdSchema,
    reportId: OpaqueAnalysisReportIdSchema,
    visibility: Type.Literal("private"),
    locale: Type.Union([Type.Literal("en"), Type.Literal("tr")]),
    detail: Type.Union([Type.Literal("concise"), Type.Literal("standard")]),
    tone: Type.Union([Type.Literal("direct"), Type.Literal("supportive")]),
    sourceFindingIds: Type.Array(OpaqueStructuredFindingIdSchema, {
      minItems: 1,
      maxItems: 8,
      uniqueItems: true,
    }),
    promptVersion: Type.String({ minLength: 1, maxLength: 64 }),
    responseSchemaVersion: Type.Literal("ai-explanation-response-v1"),
    requestedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

const AiExplanationOutputSchema = Type.Object(
  {
    summary: Type.String({ minLength: 1, maxLength: 480 }),
    blocks: Type.Array(AiExplanationBlockSchema, { minItems: 1, maxItems: 8 }),
    limitations: Type.Array(Type.String({ minLength: 1, maxLength: 240 }), {
      minItems: 1,
      maxItems: 8,
    }),
    generatedAt: Type.String({ format: "date-time" }),
  },
  { additionalProperties: false },
);

export const AiExplanationSchema = Type.Union([
  Type.Composite([
    AiExplanationBaseSchema,
    Type.Object(
      {
        state: Type.Union([Type.Literal("queued"), Type.Literal("processing")]),
      },
      { additionalProperties: false },
    ),
  ]),
  Type.Composite([
    AiExplanationBaseSchema,
    Type.Object(
      {
        state: Type.Literal("generated"),
        mode: Type.Literal("provider"),
        output: AiExplanationOutputSchema,
      },
      { additionalProperties: false },
    ),
  ]),
  Type.Composite([
    AiExplanationBaseSchema,
    Type.Object(
      {
        state: Type.Literal("fallback"),
        mode: Type.Literal("fallback"),
        fallbackReason: AiExplanationFallbackReasonSchema,
        output: AiExplanationOutputSchema,
      },
      { additionalProperties: false },
    ),
  ]),
  Type.Composite([
    AiExplanationBaseSchema,
    Type.Object(
      {
        state: Type.Literal("failed"),
        safeErrorCode: Type.String({ minLength: 1, maxLength: 64 }),
      },
      { additionalProperties: false },
    ),
  ]),
]);

export const CreateAiExplanationRequestSchema = Type.Object(
  {
    reportId: OpaqueAnalysisReportIdSchema,
    findingIds: Type.Array(OpaqueStructuredFindingIdSchema, {
      minItems: 1,
      maxItems: 8,
      uniqueItems: true,
    }),
    locale: Type.Union([Type.Literal("en"), Type.Literal("tr")]),
    detail: Type.Union([Type.Literal("concise"), Type.Literal("standard")]),
    tone: Type.Union([Type.Literal("direct"), Type.Literal("supportive")]),
  },
  { additionalProperties: false },
);

export const AiExplanationRequestAcceptedSchema = Type.Object(
  {
    explanationId: OpaqueAiExplanationIdSchema,
    state: Type.Union([
      Type.Literal("queued"),
      Type.Literal("ready"),
      Type.Literal("failed"),
    ]),
    reused: Type.Boolean(),
  },
  { additionalProperties: false },
);

export const WeeklySummarySchema = Type.Object(
  {
    summaryId: OpaqueWeeklySummaryIdSchema,
    playerId: OpaquePlayerIdSchema,
    state: Type.Union([Type.Literal("generated"), Type.Literal("no_data")]),
    periodStart: Type.String({ format: "date-time" }),
    periodEnd: Type.String({ format: "date-time" }),
    coveredMatches: Type.Integer({ minimum: 0, maximum: 50 }),
    patternCount: Type.Integer({ minimum: 0 }),
    findingCount: Type.Integer({ minimum: 0 }),
    overallTrend: ScoreTrendSchema,
    methodologyVersion: Type.String({ minLength: 1, maxLength: 64 }),
    generatedAt: Type.String({ format: "date-time" }),
    limitations: Type.Array(Type.String(), { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export const PersonalAnalysisPlayerSchema = Type.Object(
  {
    playerId: OpaquePlayerIdSchema,
    currentRiotId: Type.Object(
      { gameName: Type.String(), tagLine: Type.String() },
      { additionalProperties: false },
    ),
    reportCount: Type.Integer({ minimum: 0 }),
    latestScore: Type.Optional(PersonalAnalysisScoreSchema),
    recentFindings: Type.Array(PersonalAnalysisFindingSchema, { maxItems: 20 }),
    explanations: Type.Array(AiExplanationSchema, { maxItems: 20 }),
    goals: Type.Array(ImprovementGoalSchema, { maxItems: 100 }),
    weeklySummaries: Type.Array(WeeklySummarySchema, { maxItems: 52 }),
  },
  { additionalProperties: false },
);

export const PersonalAnalysisListSchema = Type.Object(
  {
    availability: Type.Union([
      Type.Literal("ready"),
      Type.Literal("requires_verified_riot_ownership"),
      Type.Literal("awaiting_benchmarks"),
    ]),
    items: Type.Array(PersonalAnalysisPlayerSchema, { maxItems: 16 }),
  },
  { additionalProperties: false },
);

export type ErrorEnvelope = Static<typeof ErrorEnvelopeSchema>;
export type CompanionCapability = Static<typeof CompanionCapabilitySchema>;
export type ExpansionCapabilities = Static<typeof ExpansionCapabilitiesSchema>;
export type PlayerResolveRequest = Static<typeof PlayerResolveRequestSchema>;
export type PlayerResolveAccepted = Static<typeof PlayerResolveAcceptedSchema>;
export type PlayerSummary = Static<typeof PlayerSummarySchema>;
export type RefreshJobStatus = Static<typeof RefreshJobStatusSchema>;
export type PublicMetricEnvelope = Static<typeof PublicMetricEnvelopeSchema>;
export type MatchSummary = Static<typeof MatchSummarySchema>;
export type PlayerMatchList = Static<typeof PlayerMatchListSchema>;
export type MatchDetail = Static<typeof MatchDetailSchema>;
export type ChampionRoleStatistics = Static<
  typeof ChampionRoleStatisticsSchema
>;
export type MatchupAggregate = Static<typeof MatchupAggregateSchema>;
export type SpecialistBoard = Static<typeof SpecialistBoardSchema>;
export type SpecialistProfile = Static<typeof SpecialistProfileSchema>;
export type PlayerRefreshAccepted = Static<typeof PlayerRefreshAcceptedSchema>;
export type AccountPreferences = Static<typeof AccountPreferencesSchema>;
export type AccountPreferencesPatch = Static<
  typeof AccountPreferencesPatchSchema
>;
export type AccountSelf = Static<typeof AccountSelfSchema>;
export type AccountPrivacyRequest = Static<typeof AccountPrivacyRequestSchema>;
export type AccountPrivacyRequestAccepted = Static<
  typeof AccountPrivacyRequestAcceptedSchema
>;
export type AccountPrivacyRequestParams = Static<
  typeof AccountPrivacyRequestParamsSchema
>;
export type AdminPrivacyDeadLetterParams = Static<
  typeof AdminPrivacyDeadLetterParamsSchema
>;
export type AdminPrivacyDeadLetterReplayRequest = Static<
  typeof AdminPrivacyDeadLetterReplayRequestSchema
>;
export type AdminPrivacyDeadLetterReplayAccepted = Static<
  typeof AdminPrivacyDeadLetterReplayAcceptedSchema
>;
export type RiotOwnershipCapability = Static<
  typeof RiotOwnershipCapabilitySchema
>;
export type AccountLogoutRequest = Static<typeof AccountLogoutRequestSchema>;
export type AccountDevice = Static<typeof AccountDeviceSchema>;
export type AccountDeviceList = Static<typeof AccountDeviceListSchema>;
export type AccountDeviceParams = Static<typeof AccountDeviceParamsSchema>;
export type IdempotencyHeaders = Static<typeof IdempotencyHeadersSchema>;
export type SavedPlayer = Static<typeof SavedPlayerSchema>;
export type SavedPlayerList = Static<typeof SavedPlayerListSchema>;
export type SavePlayerRequest = Static<typeof SavePlayerRequestSchema>;
export type SaveMatchupRequest = Static<typeof SaveMatchupRequestSchema>;
export type SavedMatchup = Static<typeof SavedMatchupSchema>;
export type SavedMatchupList = Static<typeof SavedMatchupListSchema>;
export type SavedMatchupParams = Static<typeof SavedMatchupParamsSchema>;
export type PerformanceCategory = Static<typeof PerformanceCategorySchema>;
export type PersonalAnalysisScore = Static<typeof PersonalAnalysisScoreSchema>;
export type PersonalAnalysisFinding = Static<
  typeof PersonalAnalysisFindingSchema
>;
export type AiExplanation = Static<typeof AiExplanationSchema>;
export type CreateAiExplanationRequest = Static<
  typeof CreateAiExplanationRequestSchema
>;
export type AiExplanationRequestAccepted = Static<
  typeof AiExplanationRequestAcceptedSchema
>;
export type ImprovementGoal = Static<typeof ImprovementGoalSchema>;
export type CreateImprovementGoalRequest = Static<
  typeof CreateImprovementGoalRequestSchema
>;
export type ImprovementGoalParams = Static<typeof ImprovementGoalParamsSchema>;
export type UpdateImprovementGoalRequest = Static<
  typeof UpdateImprovementGoalRequestSchema
>;
export type WeeklySummary = Static<typeof WeeklySummarySchema>;
export type PersonalAnalysisPlayer = Static<
  typeof PersonalAnalysisPlayerSchema
>;
export type PersonalAnalysisList = Static<typeof PersonalAnalysisListSchema>;
