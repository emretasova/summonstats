import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { getCompanionCapability } from "@summonstats/companion-core";
import {
  AdminPrivacyDeadLetterParamsSchema,
  AdminPrivacyDeadLetterReplayAcceptedSchema,
  AdminPrivacyDeadLetterReplayRequestSchema,
  AccountDeviceListSchema,
  AccountDeviceParamsSchema,
  AccountExportDownloadSchema,
  AccountLogoutRequestSchema,
  AccountPreferencesPatchSchema,
  AccountPreferencesSchema,
  AccountPrivacyRequestAcceptedSchema,
  AccountPrivacyRequestParamsSchema,
  AccountPrivacyRequestSchema,
  AccountSelfSchema,
  AiExplanationRequestAcceptedSchema,
  ChampionRoleParamsSchema,
  ChampionRoleStatisticsSchema,
  CreateAiExplanationRequestSchema,
  CreateImprovementGoalRequestSchema,
  CompanionCapabilitySchema,
  CursorQuerySchema,
  ErrorEnvelopeSchema,
  ExpansionCapabilitiesSchema,
  IdempotencyHeadersSchema,
  ImprovementGoalParamsSchema,
  ImprovementGoalSchema,
  MatchDetailSchema,
  MatchParamsSchema,
  MatchupAggregateSchema,
  MatchupParamsSchema,
  PersonalAnalysisListSchema,
  PlayerIdParamsSchema,
  PlayerMatchListParamsSchema,
  PlayerMatchListSchema,
  PlayerRefreshAcceptedSchema,
  PlayerResolveAcceptedSchema,
  PlayerResolveRequestSchema,
  PlayerSummarySchema,
  RefreshJobParamsSchema,
  RefreshJobStatusSchema,
  RiotOwnershipCapabilitySchema,
  RoutingSummarySchema,
  SavedMatchupListSchema,
  SavedMatchupParamsSchema,
  SavedMatchupSchema,
  SavedPlayerListSchema,
  SavedPlayerSchema,
  SaveMatchupRequestSchema,
  SavePlayerRequestSchema,
  SpecialistBoardQuerySchema,
  SpecialistBoardSchema,
  SpecialistParamsSchema,
  SpecialistProfileSchema,
  SystemHealthSchema,
  UpdateImprovementGoalRequestSchema,
  type ErrorEnvelope,
  type AdminPrivacyDeadLetterParams,
  type AdminPrivacyDeadLetterReplayAccepted,
  type AdminPrivacyDeadLetterReplayRequest,
  type AccountDeviceList,
  type AccountDeviceParams,
  type AccountLogoutRequest,
  type AccountPreferences,
  type AccountPreferencesPatch,
  type AccountPrivacyRequest,
  type AccountPrivacyRequestAccepted,
  type AccountPrivacyRequestParams,
  type AccountSelf,
  type AiExplanationRequestAccepted,
  type ChampionRoleStatistics,
  type CompanionCapability,
  type CreateAiExplanationRequest,
  type CreateImprovementGoalRequest,
  type ExpansionCapabilities,
  type IdempotencyHeaders,
  type ImprovementGoal,
  type ImprovementGoalParams,
  type MatchDetail,
  type MatchupAggregate,
  type PersonalAnalysisList,
  type PlayerMatchList,
  type PlayerRefreshAccepted,
  type PlayerResolveAccepted,
  type PlayerResolveRequest,
  type PlayerSummary,
  type RefreshJobStatus,
  type SavedMatchup,
  type SavedMatchupList,
  type SavedMatchupParams,
  type SavedPlayer,
  type SavedPlayerList,
  type SaveMatchupRequest,
  type SavePlayerRequest,
  type SpecialistBoard,
  type SpecialistProfile,
  type UpdateImprovementGoalRequest,
} from "@summonstats/contracts";
import { getExpansionCapabilities } from "@summonstats/expansion";
import { getRoutingSummary } from "@summonstats/riot-api-client";
import Fastify, { type FastifyError } from "fastify";

import {
  AccountDataUnavailableError,
  AccountMutationForbiddenError,
  AccountOperationConflictError,
  AccountRateLimitExceededError,
  AccountRateLimitUnavailableError,
  AccountResourceNotFoundError,
  PersonalAnalysisOwnershipRequiredError,
  disabledAccountMutationGuard,
  disabledAccountMutationRateLimiter,
  disabledAccountPrivacyOperationsService,
  disabledAccountService,
  disabledAccountExportDownloadService,
  disabledAccountSessionResolver,
  disabledPersonalAnalysisService,
  type AccountMutationGuard,
  type AccountMutationRateLimiter,
  type AccountPrivacyOperationsService,
  type AccountService,
  type AccountExportDownloadService,
  type AccountSessionResolver,
  type PersonalAnalysisService,
} from "./account-boundaries.js";
import {
  disabledPlayerReadStore,
  disabledRefreshJobReadStore,
  PublicResourceNotFoundError,
  type PlayerReadStore,
  type RefreshJobReadStore,
} from "./data-boundaries.js";
import {
  disabledPlayerRefreshQueue,
  disabledPublicAnalyticsReadStore,
  PublicAnalyticsNotFoundError,
  type PlayerRefreshQueue,
  type PublicAnalyticsReadStore,
} from "./public-analytics-boundaries.js";
import {
  disabledPlayerResolutionQueue,
  RealDataUnavailableError,
  type PlayerResolutionQueue,
} from "./resolution.js";

export interface BuildAppOptions {
  accountExportDownloadService?: AccountExportDownloadService;
  accountMutationGuard?: AccountMutationGuard;
  accountMutationRateLimiter?: AccountMutationRateLimiter;
  accountPrivacyOperationsService?: AccountPrivacyOperationsService;
  accountService?: AccountService;
  accountSessionResolver?: AccountSessionResolver;
  dataMode?: "disabled" | "local_development";
  personalAnalysisService?: PersonalAnalysisService;
  logger?: boolean;
  playerResolutionQueue?: PlayerResolutionQueue;
  playerRefreshQueue?: PlayerRefreshQueue;
  playerReadStore?: PlayerReadStore;
  publicAnalyticsReadStore?: PublicAnalyticsReadStore;
  refreshJobReadStore?: RefreshJobReadStore;
}

interface ValidationIssue {
  instancePath?: string;
  params?: { missingProperty?: string };
}

function fieldForIssue(issue: ValidationIssue): string {
  if (issue.params?.missingProperty) return issue.params.missingProperty;
  return issue.instancePath?.replace(/^\//, "") || "request";
}

function validationEnvelope(
  error: FastifyError,
  requestId: string,
): ErrorEnvelope {
  const issues = (error.validation ?? []) as ValidationIssue[];
  return {
    code: "request_validation_failed",
    messageKey: "errors.requestValidationFailed",
    requestId,
    fieldErrors: issues.map((issue) => ({
      field: fieldForIssue(issue),
      messageKey: "errors.invalidField",
    })),
  };
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? false });
  const accountService = options.accountService ?? disabledAccountService;
  const accountExportDownloadService =
    options.accountExportDownloadService ??
    disabledAccountExportDownloadService;
  const accountPrivacyOperationsService =
    options.accountPrivacyOperationsService ??
    disabledAccountPrivacyOperationsService;
  const accountMutationGuard =
    options.accountMutationGuard ?? disabledAccountMutationGuard;
  const accountMutationRateLimiter =
    options.accountMutationRateLimiter ?? disabledAccountMutationRateLimiter;
  const accountSessionResolver =
    options.accountSessionResolver ?? disabledAccountSessionResolver;
  const personalAnalysisService =
    options.personalAnalysisService ?? disabledPersonalAnalysisService;
  const playerResolutionQueue =
    options.playerResolutionQueue ?? disabledPlayerResolutionQueue;
  const playerRefreshQueue =
    options.playerRefreshQueue ?? disabledPlayerRefreshQueue;
  const playerReadStore = options.playerReadStore ?? disabledPlayerReadStore;
  const publicAnalyticsReadStore =
    options.publicAnalyticsReadStore ?? disabledPublicAnalyticsReadStore;
  const refreshJobReadStore =
    options.refreshJobReadStore ?? disabledRefreshJobReadStore;

  app.register(swagger, {
    openapi: {
      info: {
        title: "SummonStats API",
        description: "Public, versioned contracts for SummonStats analytics.",
        version: "0.1.0",
      },
      tags: [
        {
          name: "system",
          description: "Service readiness and routing metadata.",
        },
        { name: "players", description: "Platform-scoped player operations." },
        { name: "refresh", description: "Asynchronous refresh status." },
        {
          name: "matches",
          description: "Normalized Ranked Solo/Duo match data.",
        },
        {
          name: "champions",
          description: "Versioned champion and matchup aggregates.",
        },
        {
          name: "specialists",
          description: "Observable champion-specialization analytics.",
        },
        {
          name: "account",
          description: "Authenticated application account operations.",
        },
      ],
    },
  });
  app.register(swaggerUi, { routePrefix: "/documentation" });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation) {
      return reply.status(400).send(validationEnvelope(error, request.id));
    }

    if (error instanceof AccountMutationForbiddenError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(403)
        .send({
          code: "account_mutation_forbidden",
          messageKey: "errors.accountMutationForbidden",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof AccountRateLimitExceededError) {
      return reply
        .header("Cache-Control", "no-store")
        .header("Retry-After", String(error.retryAfterSeconds))
        .status(429)
        .send({
          code: "account_rate_limit_exceeded",
          messageKey: "errors.accountRateLimitExceeded",
          requestId: request.id,
          retryAfterSeconds: error.retryAfterSeconds,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof AccountRateLimitUnavailableError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(503)
        .send({
          code: "account_rate_limit_unavailable",
          messageKey: "errors.accountRateLimitUnavailable",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof AccountResourceNotFoundError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(404)
        .send({
          code:
            error.resource === "player"
              ? "saved_player_not_found"
              : error.resource === "goal"
                ? "personal_analysis_goal_not_found"
                : error.resource === "finding"
                  ? "personal_analysis_finding_not_found"
                  : error.resource === "report"
                    ? "personal_analysis_report_not_found"
                    : error.resource === "dead_letter"
                      ? "privacy_dead_letter_not_found"
                      : "account_not_found",
          messageKey:
            error.resource === "player"
              ? "errors.savedPlayerNotFound"
              : error.resource === "goal"
                ? "errors.personalAnalysisGoalNotFound"
                : error.resource === "finding"
                  ? "errors.personalAnalysisFindingNotFound"
                  : error.resource === "report"
                    ? "errors.personalAnalysisReportNotFound"
                    : error.resource === "dead_letter"
                      ? "errors.privacyDeadLetterNotFound"
                      : "errors.accountNotFound",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof AccountOperationConflictError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(409)
        .send({
          code: `account_${error.reason}`,
          messageKey: `errors.account.${error.reason}`,
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof PersonalAnalysisOwnershipRequiredError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(409)
        .send({
          code: "personal_analysis_ownership_required",
          messageKey: "errors.personalAnalysisOwnershipRequired",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof AccountDataUnavailableError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(503)
        .send({
          code: "account_data_unavailable",
          messageKey: "errors.accountDataUnavailable",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof PublicAnalyticsNotFoundError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(404)
        .send({
          code: `${error.resource}_not_found`,
          messageKey: "errors.publicAnalyticsNotFound",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    if (error instanceof RealDataUnavailableError) {
      return reply
        .header("Cache-Control", "no-store")
        .status(503)
        .send({
          code: "real_data_unavailable",
          messageKey: "errors.realDataUnavailable",
          requestId: request.id,
        } satisfies ErrorEnvelope);
    }

    request.log.error({ err: error }, "Unhandled API request error");
    return reply.status(500).send({
      code: "internal_error",
      messageKey: "errors.internal",
      requestId: request.id,
    } satisfies ErrorEnvelope);
  });

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      code: "route_not_found",
      messageKey: "errors.routeNotFound",
      requestId: request.id,
    } satisfies ErrorEnvelope),
  );

  app.register((v1, _pluginOptions, done) => {
    v1.addHook("onRequest", (request, reply, next) => {
      if (request.url.startsWith("/v1/account")) {
        reply.header("Cache-Control", "no-store");
      }
      next();
    });

    v1.get(
      "/v1/system/health",
      {
        schema: {
          operationId: "getSystemHealth",
          tags: ["system"],
          response: { 200: SystemHealthSchema, 500: ErrorEnvelopeSchema },
        },
      },
      async () => ({
        status: "ok" as const,
        service: "api" as const,
        dataMode: options.dataMode ?? ("disabled" as const),
      }),
    );

    v1.get(
      "/v1/system/routing",
      {
        schema: {
          operationId: "getSystemRouting",
          tags: ["system"],
          response: { 200: RoutingSummarySchema, 500: ErrorEnvelopeSchema },
        },
      },
      async () => getRoutingSummary(),
    );

    v1.get<{ Reply: { 200: CompanionCapability; 500: ErrorEnvelope } }>(
      "/v1/system/companion-capability",
      {
        schema: {
          operationId: "getCompanionCapability",
          tags: ["system"],
          response: {
            200: CompanionCapabilitySchema,
            500: ErrorEnvelopeSchema,
          },
        },
      },
      async () => getCompanionCapability(),
    );

    v1.get<{ Reply: { 200: ExpansionCapabilities; 500: ErrorEnvelope } }>(
      "/v1/system/expansion-capabilities",
      {
        schema: {
          operationId: "getExpansionCapabilities",
          tags: ["system"],
          response: {
            200: ExpansionCapabilitiesSchema,
            500: ErrorEnvelopeSchema,
          },
        },
      },
      async () => getExpansionCapabilities(),
    );

    v1.post<{
      Body: PlayerResolveRequest;
      Reply: {
        202: PlayerResolveAccepted;
        400: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/players/resolve",
      {
        schema: {
          operationId: "resolvePlayer",
          tags: ["players"],
          summary: "Queue a platform-scoped Riot ID resolution",
          body: PlayerResolveRequestSchema,
          response: {
            202: PlayerResolveAcceptedSchema,
            400: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        try {
          const accepted = await playerResolutionQueue.enqueue(request.body);
          return reply.status(202).send(accepted);
        } catch (error) {
          if (error instanceof RealDataUnavailableError) {
            return reply.status(503).send({
              code: "real_data_unavailable",
              messageKey: "errors.realDataUnavailable",
              requestId: request.id,
            });
          }

          throw error;
        }
      },
    );

    v1.get<{
      Params: { playerId: string };
      Reply: {
        200: PlayerSummary;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/players/:playerId",
      {
        schema: {
          operationId: "getPlayer",
          tags: ["players"],
          summary: "Read a public player summary by opaque SummonStats ID",
          params: PlayerIdParamsSchema,
          response: {
            200: PlayerSummarySchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        try {
          const player = await playerReadStore.getByPublicId(
            request.params.playerId,
          );
          return reply
            .header(
              "Cache-Control",
              "public, max-age=60, stale-while-revalidate=300",
            )
            .status(200)
            .send(player);
        } catch (error) {
          if (error instanceof PublicResourceNotFoundError) {
            return reply.status(404).send({
              code: "player_not_found",
              messageKey: "errors.playerNotFound",
              requestId: request.id,
            });
          }

          if (error instanceof RealDataUnavailableError) {
            return reply.status(503).send({
              code: "real_data_unavailable",
              messageKey: "errors.realDataUnavailable",
              requestId: request.id,
            });
          }

          throw error;
        }
      },
    );

    v1.get<{
      Params: { statusId: string };
      Reply: {
        200: RefreshJobStatus;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/refresh-jobs/:statusId",
      {
        schema: {
          operationId: "getRefreshJob",
          tags: ["refresh"],
          summary: "Read asynchronous refresh status",
          params: RefreshJobParamsSchema,
          response: {
            200: RefreshJobStatusSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        try {
          const status = await refreshJobReadStore.getByStatusId(
            request.params.statusId,
          );
          return reply
            .header("Cache-Control", "no-store")
            .status(200)
            .send(status);
        } catch (error) {
          if (error instanceof PublicResourceNotFoundError) {
            return reply.status(404).send({
              code: "refresh_job_not_found",
              messageKey: "errors.refreshJobNotFound",
              requestId: request.id,
            });
          }

          if (error instanceof RealDataUnavailableError) {
            return reply.status(503).send({
              code: "real_data_unavailable",
              messageKey: "errors.realDataUnavailable",
              requestId: request.id,
            });
          }

          throw error;
        }
      },
    );

    v1.get<{
      Params: { playerId: string };
      Querystring: { cursor?: string; count?: number };
      Reply: {
        200: PlayerMatchList;
        400: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/players/:playerId/matches",
      {
        schema: {
          operationId: "listPlayerMatches",
          tags: ["players", "matches"],
          summary: "List normalized Ranked Solo/Duo matches for a player",
          params: PlayerMatchListParamsSchema,
          querystring: CursorQuerySchema,
          response: {
            200: PlayerMatchListSchema,
            400: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await publicAnalyticsReadStore.listPlayerMatches({
          playerId: request.params.playerId,
          cursor: request.query.cursor,
          count: request.query.count ?? 20,
        });
        return reply
          .header(
            "Cache-Control",
            "public, max-age=60, stale-while-revalidate=300",
          )
          .status(200)
          .send(result);
      },
    );

    v1.post<{
      Params: { playerId: string };
      Reply: {
        202: PlayerRefreshAccepted;
        400: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/players/:playerId/refresh",
      {
        schema: {
          operationId: "refreshPlayer",
          tags: ["players", "refresh"],
          summary: "Queue a refresh for an opaque player identifier",
          params: PlayerIdParamsSchema,
          response: {
            202: PlayerRefreshAcceptedSchema,
            400: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const accepted = await playerRefreshQueue.enqueue(
          request.params.playerId,
        );
        return reply
          .header("Cache-Control", "no-store")
          .status(202)
          .send(accepted);
      },
    );

    v1.get<{
      Params: { matchId: string };
      Reply: {
        200: MatchDetail;
        400: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/matches/:matchId",
      {
        schema: {
          operationId: "getMatchDetail",
          tags: ["matches"],
          params: MatchParamsSchema,
          response: {
            200: MatchDetailSchema,
            400: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await publicAnalyticsReadStore.getMatch(
          request.params.matchId,
        );
        return reply
          .header(
            "Cache-Control",
            "public, max-age=60, stale-while-revalidate=300",
          )
          .status(200)
          .send(result);
      },
    );

    v1.get<{
      Params: {
        championId: number;
        role: "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
      };
      Reply: {
        200: ChampionRoleStatistics;
        400: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/champions/:championId/roles/:role",
      {
        schema: {
          operationId: "getChampionRoleStatistics",
          tags: ["champions"],
          params: ChampionRoleParamsSchema,
          response: {
            200: ChampionRoleStatisticsSchema,
            400: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await publicAnalyticsReadStore.getChampionRole(
          request.params,
        );
        return reply
          .header(
            "Cache-Control",
            "public, max-age=300, stale-while-revalidate=1800",
          )
          .status(200)
          .send(result);
      },
    );

    v1.get<{
      Params: {
        championId: number;
        opponentChampionId: number;
        role: "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
      };
      Reply: {
        200: MatchupAggregate;
        400: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/matchups/:championId/:role/:opponentChampionId",
      {
        schema: {
          operationId: "getMatchupAggregate",
          tags: ["champions"],
          params: MatchupParamsSchema,
          response: {
            200: MatchupAggregateSchema,
            400: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await publicAnalyticsReadStore.getMatchup(
          request.params,
        );
        return reply
          .header(
            "Cache-Control",
            "public, max-age=300, stale-while-revalidate=1800",
          )
          .status(200)
          .send(result);
      },
    );

    v1.get<{
      Querystring: {
        championId?: number;
        role?: "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
        platform?: Parameters<
          PublicAnalyticsReadStore["listSpecialists"]
        >[0]["platform"];
        cursor?: string;
        count?: number;
      };
      Reply: {
        200: SpecialistBoard;
        400: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/specialists",
      {
        schema: {
          operationId: "listSpecialists",
          tags: ["specialists"],
          querystring: SpecialistBoardQuerySchema,
          response: {
            200: SpecialistBoardSchema,
            400: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await publicAnalyticsReadStore.listSpecialists({
          ...request.query,
          count: request.query.count ?? 50,
        });
        return reply
          .header(
            "Cache-Control",
            "public, max-age=300, stale-while-revalidate=1800",
          )
          .status(200)
          .send(result);
      },
    );

    v1.get<{
      Params: { playerId: string };
      Reply: {
        200: SpecialistProfile;
        400: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/specialists/:playerId",
      {
        schema: {
          operationId: "getSpecialistProfile",
          tags: ["specialists"],
          params: SpecialistParamsSchema,
          response: {
            200: SpecialistProfileSchema,
            400: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await publicAnalyticsReadStore.getSpecialist(
          request.params.playerId,
        );
        return reply
          .header(
            "Cache-Control",
            "public, max-age=300, stale-while-revalidate=1800",
          )
          .status(200)
          .send(result);
      },
    );

    const resolveAccountActor = (headers: {
      authorization?: string;
      cookie?: string;
    }) =>
      accountSessionResolver.resolve({
        authorization: headers.authorization,
        cookie: headers.cookie,
      });

    v1.get<{
      Reply: {
        200: AccountSelf;
        401: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account",
      {
        schema: {
          operationId: "getAccountSelf",
          tags: ["account"],
          summary: "Read the authenticated application account",
          response: {
            200: AccountSelfSchema,
            401: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.header("Cache-Control", "no-store").status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }

        try {
          return reply
            .header("Cache-Control", "no-store")
            .status(200)
            .send(await accountService.getSelf(actor.userId));
        } catch (error) {
          if (error instanceof AccountDataUnavailableError) {
            return reply.status(503).send({
              code: "account_data_unavailable",
              messageKey: "errors.accountDataUnavailable",
              requestId: request.id,
            });
          }
          throw error;
        }
      },
    );

    v1.patch<{
      Body: AccountPreferencesPatch;
      Reply: {
        200: AccountPreferences;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        404: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/preferences",
      {
        schema: {
          operationId: "updateAccountPreferences",
          tags: ["account"],
          body: AccountPreferencesPatchSchema,
          response: {
            200: AccountPreferencesSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.header("Cache-Control", "no-store").status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }

        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "preferences.update",
        });

        try {
          return reply
            .header("Cache-Control", "no-store")
            .status(200)
            .send(
              await accountService.updatePreferences(
                actor.userId,
                request.body,
              ),
            );
        } catch (error) {
          if (error instanceof AccountDataUnavailableError) {
            return reply.status(503).send({
              code: "account_data_unavailable",
              messageKey: "errors.accountDataUnavailable",
              requestId: request.id,
            });
          }
          throw error;
        }
      },
    );

    v1.post<{
      Body: AccountPrivacyRequest;
      Headers: IdempotencyHeaders;
      Reply: {
        202: AccountPrivacyRequestAccepted;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        404: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/privacy-requests",
      {
        schema: {
          operationId: "createAccountPrivacyRequest",
          tags: ["account"],
          headers: IdempotencyHeadersSchema,
          body: AccountPrivacyRequestSchema,
          response: {
            202: AccountPrivacyRequestAcceptedSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.header("Cache-Control", "no-store").status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }

        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "privacy.request",
        });

        try {
          return reply
            .header("Cache-Control", "no-store")
            .status(202)
            .send(
              await accountService.requestPrivacyOperation(
                actor.userId,
                request.body,
                request.headers["idempotency-key"],
              ),
            );
        } catch (error) {
          if (error instanceof AccountDataUnavailableError) {
            return reply.status(503).send({
              code: "account_data_unavailable",
              messageKey: "errors.accountDataUnavailable",
              requestId: request.id,
            });
          }
          throw error;
        }
      },
    );

    v1.get<{
      Params: AccountPrivacyRequestParams;
      Reply: {
        200: Buffer;
        401: ErrorEnvelope;
        404: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/privacy-requests/:requestId/export",
      {
        schema: {
          operationId: "downloadAccountPrivacyExport",
          tags: ["account"],
          params: AccountPrivacyRequestParamsSchema,
          response: {
            200: AccountExportDownloadSchema,
            401: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        try {
          const artifact = await accountExportDownloadService.read(
            actor.userId,
            request.params.requestId,
          );
          if (!artifact) {
            return reply.status(404).send({
              code: "account_export_not_found",
              messageKey: "errors.accountExportNotFound",
              requestId: request.id,
            });
          }
          return reply
            .header("Content-Type", "application/gzip")
            .header(
              "Content-Disposition",
              `attachment; filename="${artifact.filename}"`,
            )
            .header("Content-Length", String(artifact.body.length))
            .header("X-Content-Type-Options", "nosniff")
            .header("X-Export-Expires-At", artifact.expiresAt.toISOString())
            .status(200)
            .send(artifact.body);
        } catch (error) {
          if (error instanceof AccountDataUnavailableError) {
            return reply.status(503).send({
              code: "account_data_unavailable",
              messageKey: "errors.accountDataUnavailable",
              requestId: request.id,
            });
          }
          throw error;
        }
      },
    );

    v1.post<{
      Params: AdminPrivacyDeadLetterParams;
      Body: AdminPrivacyDeadLetterReplayRequest;
      Reply: {
        202: AdminPrivacyDeadLetterReplayAccepted;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        404: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/admin/privacy-dead-letters/:deadLetterId/replay",
      {
        schema: {
          operationId: "replayAccountPrivacyDeadLetter",
          tags: ["account"],
          params: AdminPrivacyDeadLetterParamsSchema,
          body: AdminPrivacyDeadLetterReplayRequestSchema,
          response: {
            202: AdminPrivacyDeadLetterReplayAcceptedSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "privacy.dlq_replay",
        });
        return reply
          .status(202)
          .send(
            await accountPrivacyOperationsService.replayDeadLetter(
              actor.userId,
              request.params.deadLetterId,
              request.body,
            ),
          );
      },
    );

    v1.get(
      "/v1/account/riot-ownership-capability",
      {
        schema: {
          operationId: "getRiotOwnershipCapability",
          tags: ["account"],
          response: {
            200: RiotOwnershipCapabilitySchema,
            401: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.header("Cache-Control", "no-store").status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }

        return reply.header("Cache-Control", "no-store").status(200).send({
          state: "disabled_pending_riot_approval",
          ownershipClaimsAllowed: false,
          providerConfigured: false,
        });
      },
    );

    v1.get<{
      Reply: {
        200: SavedPlayerList;
        401: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/saved-players",
      {
        schema: {
          operationId: "listSavedPlayers",
          tags: ["account"],
          response: {
            200: SavedPlayerListSchema,
            401: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        return reply.status(200).send({
          items: await accountService.listSavedPlayers(actor.userId),
        });
      },
    );

    v1.put<{
      Params: { playerId: string };
      Body: SavePlayerRequest;
      Reply: {
        200: SavedPlayer;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        404: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/saved-players/:playerId",
      {
        schema: {
          operationId: "savePlayer",
          tags: ["account"],
          params: PlayerIdParamsSchema,
          body: SavePlayerRequestSchema,
          response: {
            200: SavedPlayerSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "player.save",
        });
        return reply
          .status(200)
          .send(
            await accountService.savePlayer(
              actor.userId,
              request.params.playerId,
              request.body,
            ),
          );
      },
    );

    v1.delete<{
      Params: { playerId: string };
      Reply: {
        204: undefined;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/saved-players/:playerId",
      {
        schema: {
          operationId: "removeSavedPlayer",
          tags: ["account"],
          params: PlayerIdParamsSchema,
          response: {
            204: { type: "null" },
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "player.remove",
        });
        await accountService.removeSavedPlayer(
          actor.userId,
          request.params.playerId,
        );
        return reply.status(204).send();
      },
    );

    v1.get<{
      Reply: {
        200: SavedMatchupList;
        401: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/saved-matchups",
      {
        schema: {
          operationId: "listSavedMatchups",
          tags: ["account"],
          response: {
            200: SavedMatchupListSchema,
            401: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        return reply.status(200).send({
          items: await accountService.listSavedMatchups(actor.userId),
        });
      },
    );

    v1.put<{
      Body: SaveMatchupRequest;
      Reply: {
        200: SavedMatchup;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/saved-matchups",
      {
        schema: {
          operationId: "saveMatchup",
          tags: ["account"],
          body: SaveMatchupRequestSchema,
          response: {
            200: SavedMatchupSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "matchup.save",
        });
        return reply
          .status(200)
          .send(await accountService.saveMatchup(actor.userId, request.body));
      },
    );

    v1.delete<{
      Params: SavedMatchupParams;
      Reply: {
        204: undefined;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/saved-matchups/:championId/:role/:opponentChampionId",
      {
        schema: {
          operationId: "removeSavedMatchup",
          tags: ["account"],
          params: SavedMatchupParamsSchema,
          response: {
            204: { type: "null" },
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "matchup.remove",
        });
        await accountService.removeSavedMatchup(actor.userId, request.params);
        return reply.status(204).send();
      },
    );

    v1.get<{
      Reply: {
        200: PersonalAnalysisList;
        401: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/analysis",
      {
        schema: {
          operationId: "getPersonalAnalysis",
          tags: ["account"],
          response: {
            200: PersonalAnalysisListSchema,
            401: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        return reply
          .status(200)
          .send(await personalAnalysisService.list(actor.userId));
      },
    );

    v1.post<{
      Body: CreateAiExplanationRequest;
      Reply: {
        202: AiExplanationRequestAccepted;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        404: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/analysis/explanations",
      {
        schema: {
          operationId: "createAiExplanation",
          tags: ["account"],
          body: CreateAiExplanationRequestSchema,
          response: {
            202: AiExplanationRequestAcceptedSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "analysis.explanation.create",
        });
        return reply
          .status(202)
          .send(
            await personalAnalysisService.requestExplanation(
              actor.userId,
              request.body,
            ),
          );
      },
    );

    v1.post<{
      Body: CreateImprovementGoalRequest;
      Reply: {
        201: ImprovementGoal;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/analysis/goals",
      {
        schema: {
          operationId: "createImprovementGoal",
          tags: ["account"],
          body: CreateImprovementGoalRequestSchema,
          response: {
            201: ImprovementGoalSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "analysis.goal.create",
        });
        return reply
          .status(201)
          .send(
            await personalAnalysisService.createGoal(
              actor.userId,
              request.body,
            ),
          );
      },
    );

    v1.patch<{
      Params: ImprovementGoalParams;
      Body: UpdateImprovementGoalRequest;
      Reply: {
        200: ImprovementGoal;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        404: ErrorEnvelope;
        409: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/analysis/goals/:goalId",
      {
        schema: {
          operationId: "updateImprovementGoal",
          tags: ["account"],
          params: ImprovementGoalParamsSchema,
          body: UpdateImprovementGoalRequestSchema,
          response: {
            200: ImprovementGoalSchema,
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            404: ErrorEnvelopeSchema,
            409: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        reply.header("Cache-Control", "no-store");
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "analysis.goal.update",
        });
        return reply
          .status(200)
          .send(
            await personalAnalysisService.updateGoal(
              actor.userId,
              request.params.goalId,
              request.body,
            ),
          );
      },
    );

    v1.get<{
      Reply: {
        200: AccountDeviceList;
        401: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/devices",
      {
        schema: {
          operationId: "listAccountDevices",
          tags: ["account"],
          response: {
            200: AccountDeviceListSchema,
            401: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        return reply.status(200).send({
          items: await accountService.listDevices(actor.userId),
        });
      },
    );

    v1.delete<{
      Params: AccountDeviceParams;
      Reply: {
        204: undefined;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        429: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/devices/:deviceId",
      {
        schema: {
          operationId: "revokeAccountDevice",
          tags: ["account"],
          params: AccountDeviceParamsSchema,
          response: {
            204: { type: "null" },
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            429: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountMutationRateLimiter.consume({
          userId: actor.userId,
          operation: "device.revoke",
        });
        await accountService.revokeDevice(
          actor.userId,
          request.params.deviceId,
        );
        return reply.status(204).send();
      },
    );

    v1.post<{
      Body: AccountLogoutRequest;
      Reply: {
        204: undefined;
        400: ErrorEnvelope;
        401: ErrorEnvelope;
        403: ErrorEnvelope;
        500: ErrorEnvelope;
        503: ErrorEnvelope;
      };
    }>(
      "/v1/account/logout",
      {
        schema: {
          operationId: "logoutAccountSession",
          tags: ["account"],
          body: AccountLogoutRequestSchema,
          response: {
            204: { type: "null" },
            400: ErrorEnvelopeSchema,
            401: ErrorEnvelopeSchema,
            403: ErrorEnvelopeSchema,
            500: ErrorEnvelopeSchema,
            503: ErrorEnvelopeSchema,
          },
        },
      },
      async (request, reply) => {
        accountMutationGuard.assertAllowed({ origin: request.headers.origin });
        const actor = await resolveAccountActor(request.headers);
        if (!actor) {
          return reply.status(401).send({
            code: "authentication_required",
            messageKey: "errors.authenticationRequired",
            requestId: request.id,
          });
        }
        await accountService.logout(actor.userId, actor.sessionToken);
        return reply.status(204).send();
      },
    );

    done();
  });

  return app;
}
