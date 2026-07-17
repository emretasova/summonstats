import type {
  AccountPreferences,
  AccountSelf,
  PlayerSummary,
} from "@summonstats/contracts";
import { afterEach, describe, expect, it } from "vitest";

import { buildApp, type BuildAppOptions } from "./app.js";
import {
  AccountRateLimitExceededError,
  PersonalAnalysisOwnershipRequiredError,
} from "./account-boundaries.js";
import { PublicResourceNotFoundError } from "./data-boundaries.js";

const apps: ReturnType<typeof buildApp>[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

function createApp(options: BuildAppOptions = {}) {
  const app = buildApp(options);
  apps.push(app);
  return app;
}

describe("SummonStats API contract", () => {
  it("publishes health and the complete Riot routing matrix", async () => {
    const app = createApp();
    const health = await app.inject({
      method: "GET",
      url: "/v1/system/health",
    });
    const routing = await app.inject({
      method: "GET",
      url: "/v1/system/routing",
    });
    const companion = await app.inject({
      method: "GET",
      url: "/v1/system/companion-capability",
    });
    const expansion = await app.inject({
      method: "GET",
      url: "/v1/system/expansion-capabilities",
    });

    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({
      status: "ok",
      service: "api",
      dataMode: "disabled",
    });
    expect(routing.statusCode).toBe(200);
    expect(routing.json().supportedPlatforms).toHaveLength(16);
    expect(routing.json().waveOnePlatforms).toEqual([
      "EUW1",
      "KR",
      "TR1",
      "NA1",
    ]);
    expect(companion.statusCode).toBe(200);
    expect(companion.json()).toMatchObject({
      state: "disabled_pending_riot_review",
      localGameClientEnabled: false,
      relayEnabled: false,
      pairingEnabled: false,
      tauriDistributionEnabled: false,
    });
    expect(expansion.statusCode).toBe(200);
    expect(expansion.json()).toMatchObject({
      regionExpansion: { state: "configured_disabled" },
      verifiedProfiles: { state: "disabled_pending_riot_review" },
      monetization: {
        state: "disabled_pending_approval",
        freeTierRequired: true,
      },
      analyticsStore: {
        state: "deferred_pending_measurements",
        currentStore: "postgresql",
      },
    });
    expect(expansion.json().regionExpansion.platforms).toHaveLength(16);
  });

  it("reports local development mode without exposing a credential", async () => {
    const app = createApp({ dataMode: "local_development" });
    const response = await app.inject({
      method: "GET",
      url: "/v1/system/health",
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: "ok",
      service: "api",
      dataMode: "local_development",
    });
    expect(response.body).not.toContain("RGAPI");
  });

  it("fails closed when real Riot ingestion is unavailable", async () => {
    const app = createApp();
    const response = await app.inject({
      method: "POST",
      url: "/v1/players/resolve",
      payload: { platform: "EUW1", gameName: "Example Player", tagLine: "EUW" },
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      code: "real_data_unavailable",
      messageKey: "errors.realDataUnavailable",
    });
    expect(response.body.toLowerCase()).not.toContain("puuid");
  });

  it("returns 202 through an explicitly injected queue", async () => {
    const app = createApp({
      playerResolutionQueue: {
        async enqueue() {
          return {
            statusId: "sts_contract_test",
            state: "queued",
            requestedAt: "2026-07-15T00:00:00.000Z",
          };
        },
      },
    });
    const response = await app.inject({
      method: "POST",
      url: "/v1/players/resolve",
      payload: { platform: "TR1", gameName: "Örnek Oyuncu", tagLine: "TR1" },
    });

    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual({
      statusId: "sts_contract_test",
      state: "queued",
      requestedAt: "2026-07-15T00:00:00.000Z",
    });
  });

  it("rejects invalid platform and Riot ID fields with a stable envelope", async () => {
    const app = createApp();
    const response = await app.inject({
      method: "POST",
      url: "/v1/players/resolve",
      payload: { platform: "MARS1", gameName: "Bad#Name", tagLine: "X" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      code: "request_validation_failed",
      messageKey: "errors.requestValidationFailed",
    });
    expect(response.json().requestId).toEqual(expect.any(String));
  });

  it("uses the stable error envelope for unknown routes", async () => {
    const app = createApp();
    const response = await app.inject({
      method: "GET",
      url: "/v1/not-a-route",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({
      code: "route_not_found",
      messageKey: "errors.routeNotFound",
      requestId: expect.any(String),
    });
  });

  it("returns a cacheable public player summary without upstream identifiers", async () => {
    const player: PlayerSummary = {
      playerId: "ply_01JZ8WQ4H8N5V2K3",
      platform: "EUW1",
      currentRiotId: { gameName: "Example Player", tagLine: "EUW" },
      summonerLevel: 321,
      profileIconId: 29,
      officialRank: {
        queue: "RANKED_SOLO_5x5",
        tier: "GRANDMASTER",
        leaguePoints: 742,
        wins: 36,
        losses: 24,
      },
      responseState: "stale",
      freshness: {
        identity: { state: "fresh", observedAt: "2026-07-15T00:00:00.000Z" },
        rank: {
          state: "stale",
          observedAt: "2026-07-14T22:00:00.000Z",
          staleAt: "2026-07-14T22:15:00.000Z",
        },
        mastery: { state: "pending" },
        matches: { state: "pending" },
        aggregates: { state: "unavailable" },
      },
      generatedAt: "2026-07-15T00:00:00.000Z",
      limitations: ["Rank is stale while an asynchronous refresh is pending."],
    };
    const app = createApp({
      playerReadStore: {
        async getByPublicId() {
          return player;
        },
      },
    });
    const response = await app.inject({
      method: "GET",
      url: `/v1/players/${player.playerId}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe(
      "public, max-age=60, stale-while-revalidate=300",
    );
    expect(response.json()).toEqual(player);
    expect(response.body.toLowerCase()).not.toContain("puuid");
  });

  it("returns no-store refresh state from an injected read boundary", async () => {
    const app = createApp({
      refreshJobReadStore: {
        async getByStatusId(statusId) {
          return {
            statusId,
            state: "running",
            submittedAt: "2026-07-15T00:00:00.000Z",
            updatedAt: "2026-07-15T00:00:05.000Z",
            retryAfterSeconds: 2,
          };
        },
      },
    });
    const response = await app.inject({
      method: "GET",
      url: "/v1/refresh-jobs/sts_01JZ8WQ4H8N5V2K3",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.json()).toMatchObject({
      state: "running",
      retryAfterSeconds: 2,
    });
  });

  it("keeps M3 read routes disabled without a real provider", async () => {
    const app = createApp();
    const [player, refresh] = await Promise.all([
      app.inject({ method: "GET", url: "/v1/players/ply_01JZ8WQ4H8N5V2K3" }),
      app.inject({
        method: "GET",
        url: "/v1/refresh-jobs/sts_01JZ8WQ4H8N5V2K3",
      }),
    ]);

    expect(player.statusCode).toBe(503);
    expect(refresh.statusCode).toBe(503);
    expect(player.json().code).toBe("real_data_unavailable");
    expect(refresh.json().code).toBe("real_data_unavailable");
  });

  it("keeps every public analytics route fail-closed without real data", async () => {
    const app = createApp();
    const responses = await Promise.all([
      app.inject({
        method: "GET",
        url: "/v1/players/ply_01JZ8WQ4H8N5V2K3/matches?count=20",
      }),
      app.inject({
        method: "POST",
        url: "/v1/players/ply_01JZ8WQ4H8N5V2K3/refresh",
      }),
      app.inject({
        method: "GET",
        url: "/v1/matches/mat_01JZ8WQ4H8N5V2K3",
      }),
      app.inject({
        method: "GET",
        url: "/v1/champions/103/roles/MIDDLE",
      }),
      app.inject({
        method: "GET",
        url: "/v1/matchups/103/MIDDLE/238",
      }),
      app.inject({ method: "GET", url: "/v1/specialists?platform=EUW1" }),
      app.inject({
        method: "GET",
        url: "/v1/specialists/ply_01JZ8WQ4H8N5V2K3",
      }),
    ]);

    for (const response of responses) {
      expect(response.statusCode).toBe(503);
      expect(response.json()).toMatchObject({
        code: "real_data_unavailable",
        messageKey: "errors.realDataUnavailable",
      });
      expect(response.body.toLowerCase()).not.toContain("puuid");
    }
  });

  it("returns a cacheable match list and no-store refresh acceptance through injected providers", async () => {
    const app = createApp({
      publicAnalyticsReadStore: {
        async listPlayerMatches({ playerId, count }) {
          expect(count).toBe(5);
          return {
            playerId,
            items: [],
            responseState: "fresh",
            generatedAt: "2026-07-16T00:00:00.000Z",
            limitations: ["Ranked Solo/Duo queue 420 only."],
          };
        },
        async getMatch() {
          throw new Error("not used");
        },
        async getChampionRole() {
          throw new Error("not used");
        },
        async getMatchup() {
          throw new Error("not used");
        },
        async listSpecialists() {
          throw new Error("not used");
        },
        async getSpecialist() {
          throw new Error("not used");
        },
      },
      playerRefreshQueue: {
        async enqueue(playerId) {
          expect(playerId).toBe("ply_01JZ8WQ4H8N5V2K3");
          return {
            statusId: "sts_01JZ8WQ4H8N5V2K3",
            state: "queued",
            requestedAt: "2026-07-16T00:00:00.000Z",
          };
        },
      },
    });
    const list = await app.inject({
      method: "GET",
      url: "/v1/players/ply_01JZ8WQ4H8N5V2K3/matches?count=5",
    });
    const refresh = await app.inject({
      method: "POST",
      url: "/v1/players/ply_01JZ8WQ4H8N5V2K3/refresh",
    });

    expect(list.statusCode).toBe(200);
    expect(list.headers["cache-control"]).toBe(
      "public, max-age=60, stale-while-revalidate=300",
    );
    expect(list.json()).toMatchObject({
      playerId: "ply_01JZ8WQ4H8N5V2K3",
      items: [],
      responseState: "fresh",
    });
    expect(refresh.statusCode).toBe(202);
    expect(refresh.headers["cache-control"]).toBe("no-store");
  });

  it("does not expose internal existence details for missing players", async () => {
    const app = createApp({
      playerReadStore: {
        async getByPublicId() {
          throw new PublicResourceNotFoundError("player");
        },
      },
    });
    const response = await app.inject({
      method: "GET",
      url: "/v1/players/ply_01JZ8WQ4H8N5V2K3",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({
      code: "player_not_found",
      messageKey: "errors.playerNotFound",
    });
  });

  it("fails closed for unauthenticated or unconfigured account reads", async () => {
    const unauthenticated = createApp();
    const unauthenticatedResponse = await unauthenticated.inject({
      method: "GET",
      url: "/v1/account",
    });
    expect(unauthenticatedResponse.statusCode).toBe(401);
    expect(unauthenticatedResponse.headers["cache-control"]).toBe("no-store");

    const authenticated = createApp({
      accountSessionResolver: {
        async resolve() {
          return {
            userId: "internal-user-id",
            sessionToken: "contract-session-token",
          };
        },
      },
    });
    const unavailableResponse = await authenticated.inject({
      method: "GET",
      url: "/v1/account",
    });
    expect(unavailableResponse.statusCode).toBe(503);
    expect(unavailableResponse.headers["cache-control"]).toBe("no-store");
    expect(unavailableResponse.json().code).toBe("account_data_unavailable");
  });

  it("rejects account mutations when the same-origin guard is not configured", async () => {
    const app = createApp();
    const response = await app.inject({
      method: "PATCH",
      url: "/v1/account/preferences",
      headers: { origin: "https://attacker.example" },
      payload: { locale: "tr" },
    });

    expect(response.statusCode).toBe(403);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.json().code).toBe("account_mutation_forbidden");
  });

  it("fails closed without a mutation budget and publishes retry evidence", async () => {
    const accountSessionResolver = {
      async resolve() {
        return {
          userId: "internal-user-id",
          sessionToken: "contract-session-token",
        };
      },
    };
    const accountMutationGuard = { assertAllowed() {} };
    const unavailable = createApp({
      accountMutationGuard,
      accountSessionResolver,
    });
    const unavailableResponse = await unavailable.inject({
      method: "PATCH",
      url: "/v1/account/preferences",
      headers: { origin: "https://app.example.com" },
      payload: { locale: "tr" },
    });
    expect(unavailableResponse.statusCode).toBe(503);
    expect(unavailableResponse.json().code).toBe(
      "account_rate_limit_unavailable",
    );

    const limited = createApp({
      accountMutationGuard,
      accountSessionResolver,
      accountMutationRateLimiter: {
        async consume() {
          throw new AccountRateLimitExceededError(37);
        },
      },
    });
    const limitedResponse = await limited.inject({
      method: "PATCH",
      url: "/v1/account/preferences",
      headers: { origin: "https://app.example.com" },
      payload: { locale: "tr" },
    });
    expect(limitedResponse.statusCode).toBe(429);
    expect(limitedResponse.headers["retry-after"]).toBe("37");
    expect(limitedResponse.json()).toMatchObject({
      code: "account_rate_limit_exceeded",
      retryAfterSeconds: 37,
    });
  });

  it("requires an idempotency key for privacy requests", async () => {
    const app = createApp({
      accountMutationGuard: { assertAllowed() {} },
      accountSessionResolver: {
        async resolve() {
          return {
            userId: "internal-user-id",
            sessionToken: "contract-session-token",
          };
        },
      },
    });
    const response = await app.inject({
      method: "POST",
      url: "/v1/account/privacy-requests",
      headers: { origin: "https://app.example.com" },
      payload: { requestType: "export" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.json().code).toBe("request_validation_failed");
  });

  it("serves only opaque, no-store M4 account contracts through injected boundaries", async () => {
    const preferences: AccountPreferences = {
      locale: "tr",
      timezone: "Europe/Istanbul",
      analyticsConsent: false,
      productEmailConsent: false,
    };
    const account: AccountSelf = {
      userId: "usr_01JZ8WQ4H8N5V2K3",
      email: "member@example.com",
      emailVerified: true,
      lifecycleState: "active",
      preferences,
      capabilities: {
        savedContent: true,
        privacyExport: true,
        accountDeletion: true,
        riotOwnership: "disabled_pending_riot_approval",
      },
    };
    const app = createApp({
      accountMutationGuard: {
        assertAllowed(request) {
          expect(request.origin).toBe("https://app.example.com");
        },
      },
      accountSessionResolver: {
        async resolve(request) {
          return request.authorization === "Bearer test-session"
            ? {
                userId: "internal-user-id",
                sessionToken: "contract-session-token",
              }
            : null;
        },
      },
      accountMutationRateLimiter: {
        async consume() {},
      },
      accountService: {
        async getSelf(userId) {
          expect(userId).toBe("internal-user-id");
          return account;
        },
        async logout(userId, sessionToken) {
          expect(userId).toBe("internal-user-id");
          expect(sessionToken).toBe("contract-session-token");
        },
        async updatePreferences(userId, patch) {
          expect(userId).toBe("internal-user-id");
          return { ...preferences, ...patch };
        },
        async requestPrivacyOperation(userId, request, idempotencyKey) {
          expect(userId).toBe("internal-user-id");
          expect(idempotencyKey).toBe("contract-idempotency-key");
          return {
            requestId: "prq_01JZ8WQ4H8N5V2K3",
            requestType: request.requestType,
            state: "requested",
            requestedAt: "2026-07-15T00:00:00.000Z",
          };
        },
        async listSavedPlayers() {
          return [];
        },
        async savePlayer(_userId, playerId, request) {
          return {
            playerId,
            currentRiotId: { gameName: "Saved Player", tagLine: "EUW" },
            platforms: ["EUW1"],
            relationship: request.relationship,
            savedAt: "2026-07-15T00:00:00.000Z",
          };
        },
        async removeSavedPlayer() {},
        async listSavedMatchups() {
          return [];
        },
        async saveMatchup(_userId, request) {
          return {
            ...request,
            savedAt: "2026-07-15T00:00:00.000Z",
          };
        },
        async removeSavedMatchup() {},
        async listDevices() {
          return [
            {
              deviceId: "dev_01JZ8WQ4H8N5V2K3",
              displayName: "Windows companion",
              createdAt: "2026-07-15T00:00:00.000Z",
              lastSeenAt: null,
            },
          ];
        },
        async revokeDevice() {},
      },
    });
    const headers = {
      authorization: "Bearer test-session",
      origin: "https://app.example.com",
      "idempotency-key": "contract-idempotency-key",
    };
    const [
      self,
      updated,
      privacy,
      ownership,
      savedPlayers,
      savedPlayer,
      removedPlayer,
      savedMatchups,
      savedMatchup,
      removedMatchup,
      devices,
      revokedDevice,
      logout,
    ] = await Promise.all([
      app.inject({ method: "GET", url: "/v1/account", headers }),
      app.inject({
        method: "PATCH",
        url: "/v1/account/preferences",
        headers,
        payload: { analyticsConsent: true },
      }),
      app.inject({
        method: "POST",
        url: "/v1/account/privacy-requests",
        headers,
        payload: { requestType: "export" },
      }),
      app.inject({
        method: "GET",
        url: "/v1/account/riot-ownership-capability",
        headers,
      }),
      app.inject({
        method: "GET",
        url: "/v1/account/saved-players",
        headers,
      }),
      app.inject({
        method: "PUT",
        url: "/v1/account/saved-players/ply_01JZ8WQ4H8N5V2K3",
        headers,
        payload: { relationship: "followed" },
      }),
      app.inject({
        method: "DELETE",
        url: "/v1/account/saved-players/ply_01JZ8WQ4H8N5V2K3",
        headers,
      }),
      app.inject({
        method: "GET",
        url: "/v1/account/saved-matchups",
        headers,
      }),
      app.inject({
        method: "PUT",
        url: "/v1/account/saved-matchups",
        headers,
        payload: {
          championId: 103,
          opponentChampionId: 238,
          role: "MIDDLE",
        },
      }),
      app.inject({
        method: "DELETE",
        url: "/v1/account/saved-matchups/103/MIDDLE/238",
        headers,
      }),
      app.inject({
        method: "GET",
        url: "/v1/account/devices",
        headers,
      }),
      app.inject({
        method: "DELETE",
        url: "/v1/account/devices/dev_01JZ8WQ4H8N5V2K3",
        headers,
      }),
      app.inject({
        method: "POST",
        url: "/v1/account/logout",
        headers,
        payload: {},
      }),
    ]);

    expect(self.statusCode).toBe(200);
    expect(self.headers["cache-control"]).toBe("no-store");
    expect(self.json()).toEqual(account);
    expect(self.body.toLowerCase()).not.toContain("puuid");
    expect(updated.statusCode).toBe(200);
    expect(updated.json().analyticsConsent).toBe(true);
    expect(privacy.statusCode).toBe(202);
    expect(privacy.json().requestId).toMatch(/^prq_/);
    expect(ownership.statusCode).toBe(200);
    expect(ownership.json()).toEqual({
      state: "disabled_pending_riot_approval",
      ownershipClaimsAllowed: false,
      providerConfigured: false,
    });
    expect(ownership.body).not.toMatch(/client|secret|subject/i);
    expect(savedPlayers.json()).toEqual({ items: [] });
    expect(savedPlayer.statusCode).toBe(200);
    expect(savedPlayer.json()).toMatchObject({
      playerId: "ply_01JZ8WQ4H8N5V2K3",
      relationship: "followed",
    });
    expect(removedPlayer.statusCode).toBe(204);
    expect(savedMatchups.json()).toEqual({ items: [] });
    expect(savedMatchup.statusCode).toBe(200);
    expect(savedMatchup.json()).toMatchObject({
      championId: 103,
      opponentChampionId: 238,
      role: "MIDDLE",
    });
    expect(removedMatchup.statusCode).toBe(204);
    expect(devices.statusCode).toBe(200);
    expect(devices.json()).toMatchObject({
      items: [{ deviceId: "dev_01JZ8WQ4H8N5V2K3" }],
    });
    expect(devices.body.toLowerCase()).not.toContain("publickey");
    expect(revokedDevice.statusCode).toBe(204);
    expect(logout.statusCode).toBe(204);
  });

  it("keeps M5 analysis owner-only and exposes guarded goal mutations", async () => {
    const consumed: string[] = [];
    const goal = {
      goalId: "gol_01JZ8WQ4H8N5V2K3",
      playerId: "ply_01JZ8WQ4H8N5V2K3",
      category: "vision_information" as const,
      direction: "at_least" as const,
      targetValue: 70,
      windowMatches: 20 as const,
      minimumSnapshots: 4,
      status: "active" as const,
      createdAt: "2026-07-16T00:00:00.000Z",
      updatedAt: "2026-07-16T00:00:00.000Z",
    };
    const app = createApp({
      accountSessionResolver: {
        async resolve() {
          return {
            userId: "00000000-0000-4000-8000-000000000001",
            sessionToken: "valid-session-token-1234",
          };
        },
      },
      accountMutationGuard: { assertAllowed() {} },
      accountMutationRateLimiter: {
        async consume(input) {
          consumed.push(input.operation);
        },
      },
      personalAnalysisService: {
        async list() {
          return { availability: "ready", items: [] };
        },
        async createGoal(_userId, request) {
          expect(request.playerId).toBe(goal.playerId);
          return goal;
        },
        async updateGoal(_userId, goalId, request) {
          expect(goalId).toBe(goal.goalId);
          return { ...goal, status: request.status };
        },
        async requestExplanation(_userId, request) {
          expect(request).toEqual({
            reportId: "rpt_01JZ8WQ4H8N5V2K3",
            findingIds: ["fnd_01JZ8WQ4H8N5V2K3"],
            locale: "tr",
            detail: "standard",
            tone: "supportive",
          });
          return {
            explanationId: "aix_01JZ8WQ4H8N5V2K3",
            state: "queued",
            reused: false,
          };
        },
      },
    });
    const headers = {
      cookie: "authjs.session-token=valid-session-token-1234",
      origin: "https://app.example.com",
    };

    const analysis = await app.inject({
      method: "GET",
      url: "/v1/account/analysis",
      headers,
    });
    const created = await app.inject({
      method: "POST",
      url: "/v1/account/analysis/goals",
      headers,
      payload: {
        playerId: goal.playerId,
        category: goal.category,
        direction: goal.direction,
        targetValue: goal.targetValue,
        windowMatches: goal.windowMatches,
        minimumSnapshots: goal.minimumSnapshots,
        sourceFindingIds: ["fnd_01JZ8WQ4H8N5V2K3"],
      },
    });
    const updated = await app.inject({
      method: "PATCH",
      url: `/v1/account/analysis/goals/${goal.goalId}`,
      headers,
      payload: { status: "paused" },
    });
    const explanation = await app.inject({
      method: "POST",
      url: "/v1/account/analysis/explanations",
      headers,
      payload: {
        reportId: "rpt_01JZ8WQ4H8N5V2K3",
        findingIds: ["fnd_01JZ8WQ4H8N5V2K3"],
        locale: "tr",
        detail: "standard",
        tone: "supportive",
      },
    });

    expect(analysis.statusCode).toBe(200);
    expect(analysis.headers["cache-control"]).toBe("no-store");
    expect(analysis.json()).toEqual({ availability: "ready", items: [] });
    expect(created.statusCode).toBe(201);
    expect(created.json()).toEqual(goal);
    expect(updated.statusCode).toBe(200);
    expect(updated.json()).toMatchObject({
      goalId: goal.goalId,
      status: "paused",
    });
    expect(explanation.statusCode).toBe(202);
    expect(explanation.headers["cache-control"]).toBe("no-store");
    expect(explanation.json()).toEqual({
      explanationId: "aix_01JZ8WQ4H8N5V2K3",
      state: "queued",
      reused: false,
    });
    expect(consumed).toEqual([
      "analysis.goal.create",
      "analysis.goal.update",
      "analysis.explanation.create",
    ]);
    expect(
      `${analysis.body}${created.body}${updated.body}${explanation.body}`.toLowerCase(),
    ).not.toContain("puuid");
  });

  it("fails closed when personal analysis ownership is not verified", async () => {
    const app = createApp({
      accountSessionResolver: {
        async resolve() {
          return {
            userId: "00000000-0000-4000-8000-000000000001",
            sessionToken: "valid-session-token-1234",
          };
        },
      },
      accountMutationGuard: { assertAllowed() {} },
      accountMutationRateLimiter: { async consume() {} },
      personalAnalysisService: {
        async list() {
          return {
            availability: "requires_verified_riot_ownership",
            items: [],
          };
        },
        async createGoal() {
          throw new PersonalAnalysisOwnershipRequiredError();
        },
        async updateGoal() {
          throw new PersonalAnalysisOwnershipRequiredError();
        },
        async requestExplanation() {
          throw new PersonalAnalysisOwnershipRequiredError();
        },
      },
    });
    const response = await app.inject({
      method: "POST",
      url: "/v1/account/analysis/goals",
      headers: {
        cookie: "authjs.session-token=valid-session-token-1234",
        origin: "https://app.example.com",
      },
      payload: {
        playerId: "ply_01JZ8WQ4H8N5V2K3",
        category: "lane_execution",
        direction: "at_least",
        targetValue: 65,
        windowMatches: 20,
        minimumSnapshots: 4,
        sourceFindingIds: [],
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({
      code: "personal_analysis_ownership_required",
    });
  });

  it("streams an authenticated short-lived account export without caching", async () => {
    const body = Buffer.from("gzip-export-fixture");
    const app = createApp({
      accountSessionResolver: {
        async resolve() {
          return {
            userId: "00000000-0000-4000-8000-000000000001",
            sessionToken: "valid-session-token-1234",
          };
        },
      },
      accountExportDownloadService: {
        async read(userId, requestId) {
          expect(userId).toBe("00000000-0000-4000-8000-000000000001");
          expect(requestId).toBe("prq_contract_export_01");
          return {
            body,
            filename: "prq_contract_export_01.json.gz",
            expiresAt: new Date("2026-07-16T00:00:00.000Z"),
          };
        },
      },
    });
    const response = await app.inject({
      method: "GET",
      url: "/v1/account/privacy-requests/prq_contract_export_01/export",
      headers: { cookie: "authjs.session-token=valid-session-token-1234" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers).toMatchObject({
      "cache-control": "no-store",
      "content-type": "application/gzip",
      "content-disposition":
        'attachment; filename="prq_contract_export_01.json.gz"',
      "x-content-type-options": "nosniff",
      "x-export-expires-at": "2026-07-16T00:00:00.000Z",
    });
    expect(response.rawPayload).toEqual(body);
  });

  it("exposes DLQ replay only through authenticated, guarded, budgeted operations", async () => {
    const app = createApp({
      accountSessionResolver: {
        async resolve() {
          return {
            userId: "00000000-0000-4000-8000-000000000001",
            sessionToken: "valid-session-token-1234",
          };
        },
      },
      accountMutationGuard: { assertAllowed() {} },
      accountMutationRateLimiter: { async consume() {} },
      accountPrivacyOperationsService: {
        async replayDeadLetter(actorUserId, deadLetterId, request) {
          expect(actorUserId).toBe("00000000-0000-4000-8000-000000000001");
          expect(request.reason).toBe("operator_retry_after_fix");
          return {
            deadLetterId,
            requestId: "prq_contract_replay_01",
            state: "queued",
          };
        },
      },
    });
    const response = await app.inject({
      method: "POST",
      url: "/v1/admin/privacy-dead-letters/dlq_contract_fixture_01/replay",
      headers: {
        cookie: "authjs.session-token=valid-session-token-1234",
        origin: "https://app.example.com",
      },
      payload: { reason: "operator_retry_after_fix" },
    });
    expect(response.statusCode).toBe(202);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.json()).toEqual({
      deadLetterId: "dlq_contract_fixture_01",
      requestId: "prq_contract_replay_01",
      state: "queued",
    });
  });

  it("generates OpenAPI from the registered route schemas", async () => {
    const app = createApp();
    await app.ready();
    const document = app.swagger();

    expect(document).toHaveProperty("openapi", "3.0.3");
    expect(document.paths?.["/v1/players/resolve"]?.post).toBeDefined();
    expect(document.paths?.["/v1/players/{playerId}"]?.get?.operationId).toBe(
      "getPlayer",
    );
    expect(
      document.paths?.["/v1/refresh-jobs/{statusId}"]?.get?.operationId,
    ).toBe("getRefreshJob");
    expect(
      document.paths?.["/v1/players/{playerId}/matches"]?.get?.operationId,
    ).toBe("listPlayerMatches");
    expect(
      document.paths?.["/v1/players/{playerId}/refresh"]?.post?.operationId,
    ).toBe("refreshPlayer");
    expect(document.paths?.["/v1/matches/{matchId}"]?.get?.operationId).toBe(
      "getMatchDetail",
    );
    expect(
      document.paths?.["/v1/champions/{championId}/roles/{role}"]?.get
        ?.operationId,
    ).toBe("getChampionRoleStatistics");
    expect(document.paths?.["/v1/specialists"]?.get?.operationId).toBe(
      "listSpecialists",
    );
    expect(document.paths?.["/v1/account"]?.get?.operationId).toBe(
      "getAccountSelf",
    );
    expect(
      document.paths?.["/v1/account/privacy-requests"]?.post?.operationId,
    ).toBe("createAccountPrivacyRequest");
    expect(
      document.paths?.["/v1/account/privacy-requests/{requestId}/export"]?.get
        ?.operationId,
    ).toBe("downloadAccountPrivacyExport");
    expect(
      document.paths?.["/v1/admin/privacy-dead-letters/{deadLetterId}/replay"]
        ?.post?.operationId,
    ).toBe("replayAccountPrivacyDeadLetter");
    expect(
      document.paths?.["/v1/account/saved-players/{playerId}"]?.put
        ?.operationId,
    ).toBe("savePlayer");
    expect(document.paths?.["/v1/account/devices"]?.get?.operationId).toBe(
      "listAccountDevices",
    );
    expect(document.paths?.["/v1/account/logout"]?.post?.operationId).toBe(
      "logoutAccountSession",
    );
    expect(
      document.paths?.["/v1/account/saved-matchups"]?.put?.operationId,
    ).toBe("saveMatchup");
    expect(document.paths?.["/v1/account/analysis"]?.get?.operationId).toBe(
      "getPersonalAnalysis",
    );
    expect(
      document.paths?.["/v1/account/analysis/goals"]?.post?.operationId,
    ).toBe("createImprovementGoal");
  });
});
