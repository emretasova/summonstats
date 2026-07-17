import { and, desc, eq, gt, inArray, isNull, ne } from "drizzle-orm";
import type {
  AccountDevice,
  AccountPreferences,
  AccountPreferencesPatch,
  AccountPrivacyRequestAccepted,
  AccountSelf,
  SavedMatchup,
  SavedMatchupParams,
  SavedPlayer,
  SaveMatchupRequest,
  SavePlayerRequest,
} from "@summonstats/contracts/v1";

import type { SummonStatsDatabase } from "./client";
import {
  accountPrivacyRequests,
  applicationDevices,
  applicationUsers,
  authSessions,
  jobRuns,
  riotAccounts,
  riotPlatformAccounts,
  savedMatchups,
  userPreferences,
  userRiotAccountLinks,
} from "./schema";

export class AccountRepositoryNotFoundError extends Error {
  constructor(readonly resource: "account" | "player") {
    super(`${resource} was not found.`);
    this.name = "AccountRepositoryNotFoundError";
  }
}

export class AccountRepositoryConflictError extends Error {
  constructor(readonly reason: "deletion_pending" | "ownership_protected") {
    super(`Account operation conflicts with ${reason}.`);
    this.name = "AccountRepositoryConflictError";
  }
}

export interface AccountRepository {
  resolveActiveSession(
    sessionToken: string,
    now?: Date,
  ): Promise<string | null>;
  revokeCurrentSession(userId: string, sessionToken: string): Promise<void>;
  getSelf(userId: string): Promise<AccountSelf>;
  updatePreferences(
    userId: string,
    patch: AccountPreferencesPatch,
  ): Promise<AccountPreferences>;
  requestPrivacyOperation(input: {
    userId: string;
    requestType: "export" | "delete";
    idempotencyKeyHash: string;
    now?: Date;
  }): Promise<AccountPrivacyRequestAccepted>;
  listSavedPlayers(userId: string): Promise<SavedPlayer[]>;
  savePlayer(
    userId: string,
    playerId: string,
    request: SavePlayerRequest,
  ): Promise<SavedPlayer>;
  removeSavedPlayer(userId: string, playerId: string): Promise<void>;
  listSavedMatchups(userId: string): Promise<SavedMatchup[]>;
  saveMatchup(
    userId: string,
    request: SaveMatchupRequest,
  ): Promise<SavedMatchup>;
  removeSavedMatchup(userId: string, params: SavedMatchupParams): Promise<void>;
  listDevices(userId: string): Promise<AccountDevice[]>;
  revokeDevice(userId: string, deviceId: string, now?: Date): Promise<void>;
}

function accountCapabilities(): AccountSelf["capabilities"] {
  return {
    savedContent: true,
    privacyExport: true,
    accountDeletion: true,
    riotOwnership: "disabled_pending_riot_approval",
  };
}

export function createAccountRepository(
  db: SummonStatsDatabase,
): AccountRepository {
  async function requireActiveUser(userId: string) {
    const [user] = await db
      .select({ id: applicationUsers.id })
      .from(applicationUsers)
      .where(
        and(
          eq(applicationUsers.id, userId),
          eq(applicationUsers.lifecycleState, "active"),
        ),
      )
      .limit(1);
    if (!user) throw new AccountRepositoryNotFoundError("account");
  }

  async function readSavedPlayer(
    userId: string,
    playerId: string,
  ): Promise<SavedPlayer> {
    const [row] = await db
      .select({
        riotAccountId: riotAccounts.id,
        playerId: riotAccounts.publicId,
        gameName: riotAccounts.currentGameName,
        tagLine: riotAccounts.currentTagLine,
        relationship: userRiotAccountLinks.relationship,
        savedAt: userRiotAccountLinks.createdAt,
      })
      .from(userRiotAccountLinks)
      .innerJoin(
        riotAccounts,
        eq(userRiotAccountLinks.riotAccountId, riotAccounts.id),
      )
      .where(
        and(
          eq(userRiotAccountLinks.userId, userId),
          eq(riotAccounts.publicId, playerId),
          eq(riotAccounts.lifecycleState, "active"),
          inArray(userRiotAccountLinks.relationship, ["saved", "followed"]),
        ),
      )
      .limit(1);
    if (!row || row.relationship === "owned") {
      throw new AccountRepositoryNotFoundError("player");
    }

    const platformRows = await db
      .select({ platform: riotPlatformAccounts.platform })
      .from(riotPlatformAccounts)
      .where(eq(riotPlatformAccounts.riotAccountId, row.riotAccountId));

    return {
      playerId: row.playerId,
      currentRiotId: { gameName: row.gameName, tagLine: row.tagLine },
      platforms: platformRows.map(({ platform }) => platform),
      relationship: row.relationship,
      savedAt: row.savedAt.toISOString(),
    };
  }

  return {
    async resolveActiveSession(sessionToken, now = new Date()) {
      const [session] = await db
        .select({ userId: authSessions.userId })
        .from(authSessions)
        .innerJoin(
          applicationUsers,
          eq(authSessions.userId, applicationUsers.id),
        )
        .where(
          and(
            eq(authSessions.sessionToken, sessionToken),
            gt(authSessions.expires, now),
            eq(applicationUsers.lifecycleState, "active"),
          ),
        )
        .limit(1);
      return session?.userId ?? null;
    },

    async revokeCurrentSession(userId, sessionToken) {
      await db
        .delete(authSessions)
        .where(
          and(
            eq(authSessions.userId, userId),
            eq(authSessions.sessionToken, sessionToken),
          ),
        );
    },

    async getSelf(userId) {
      const [user] = await db
        .select()
        .from(applicationUsers)
        .where(
          and(
            eq(applicationUsers.id, userId),
            ne(applicationUsers.lifecycleState, "deleted"),
          ),
        )
        .limit(1);
      if (!user || user.lifecycleState === "deleted") {
        throw new AccountRepositoryNotFoundError("account");
      }

      const [preference] = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId))
        .limit(1);
      return {
        userId: user.publicId,
        email: user.email,
        emailVerified: user.emailVerified !== null,
        lifecycleState: user.lifecycleState,
        preferences: {
          locale: preference?.locale ?? user.locale,
          timezone: preference?.timezone ?? user.timezone,
          analyticsConsent: preference?.analyticsConsent ?? false,
          productEmailConsent: preference?.productEmailConsent ?? false,
        },
        capabilities: accountCapabilities(),
      };
    },

    async updatePreferences(userId, patch) {
      return db.transaction(async (tx) => {
        const [user] = await tx
          .select({
            locale: applicationUsers.locale,
            timezone: applicationUsers.timezone,
          })
          .from(applicationUsers)
          .where(
            and(
              eq(applicationUsers.id, userId),
              eq(applicationUsers.lifecycleState, "active"),
            ),
          )
          .limit(1);
        if (!user) throw new AccountRepositoryNotFoundError("account");

        const [current] = await tx
          .select()
          .from(userPreferences)
          .where(eq(userPreferences.userId, userId))
          .limit(1);
        const next: AccountPreferences = {
          locale: patch.locale ?? current?.locale ?? user.locale,
          timezone: patch.timezone ?? current?.timezone ?? user.timezone,
          analyticsConsent:
            patch.analyticsConsent ?? current?.analyticsConsent ?? false,
          productEmailConsent:
            patch.productEmailConsent ?? current?.productEmailConsent ?? false,
        };
        const now = new Date();
        await tx
          .insert(userPreferences)
          .values({ userId, ...next, updatedAt: now })
          .onConflictDoUpdate({
            target: userPreferences.userId,
            set: { ...next, updatedAt: now },
          });
        await tx
          .update(applicationUsers)
          .set({ locale: next.locale, timezone: next.timezone, updatedAt: now })
          .where(eq(applicationUsers.id, userId));
        return next;
      });
    },

    async requestPrivacyOperation(input) {
      const now = input.now ?? new Date();
      return db.transaction(async (tx) => {
        const [user] = await tx
          .select({ lifecycleState: applicationUsers.lifecycleState })
          .from(applicationUsers)
          .where(eq(applicationUsers.id, input.userId))
          .limit(1);
        if (!user || user.lifecycleState === "deleted") {
          throw new AccountRepositoryNotFoundError("account");
        }

        const [existing] = await tx
          .select()
          .from(accountPrivacyRequests)
          .where(
            eq(accountPrivacyRequests.idempotencyKey, input.idempotencyKeyHash),
          )
          .limit(1);
        if (existing) {
          return {
            requestId: existing.publicId,
            requestType: existing.requestType,
            state: "requested" as const,
            requestedAt: existing.requestedAt.toISOString(),
          };
        }

        if (
          user.lifecycleState === "deletion_requested" &&
          input.requestType === "export"
        ) {
          throw new AccountRepositoryConflictError("deletion_pending");
        }

        const [insertedPrivacyRequest] = await tx
          .insert(accountPrivacyRequests)
          .values({
            userId: input.userId,
            requestType: input.requestType,
            idempotencyKey: input.idempotencyKeyHash,
            requestedAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({
            target: accountPrivacyRequests.idempotencyKey,
          })
          .returning();
        const privacyRequest =
          insertedPrivacyRequest ??
          (
            await tx
              .select()
              .from(accountPrivacyRequests)
              .where(
                eq(
                  accountPrivacyRequests.idempotencyKey,
                  input.idempotencyKeyHash,
                ),
              )
              .limit(1)
          )[0];
        if (!privacyRequest) {
          throw new Error("Privacy request could not be read after insertion.");
        }

        await tx
          .insert(jobRuns)
          .values({
            queue: "maintenance",
            jobType: `account.${input.requestType}`,
            idempotencyKey: input.idempotencyKeyHash,
            trigger: "account_privacy",
            priority: 50,
            subjectRef: privacyRequest.publicId,
            methodVersion: "account-privacy-v1",
            queuedAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: jobRuns.idempotencyKey });

        if (input.requestType === "delete") {
          await tx
            .update(applicationUsers)
            .set({ lifecycleState: "deletion_requested", updatedAt: now })
            .where(eq(applicationUsers.id, input.userId));
          await tx
            .delete(authSessions)
            .where(eq(authSessions.userId, input.userId));
          await tx
            .update(applicationDevices)
            .set({ revokedAt: now })
            .where(
              and(
                eq(applicationDevices.userId, input.userId),
                isNull(applicationDevices.revokedAt),
              ),
            );
        }

        return {
          requestId: privacyRequest.publicId,
          requestType: privacyRequest.requestType,
          state: "requested" as const,
          requestedAt: privacyRequest.requestedAt.toISOString(),
        };
      });
    },

    async listSavedPlayers(userId) {
      await requireActiveUser(userId);
      const rows = await db
        .select({
          riotAccountId: riotAccounts.id,
          playerId: riotAccounts.publicId,
          gameName: riotAccounts.currentGameName,
          tagLine: riotAccounts.currentTagLine,
          relationship: userRiotAccountLinks.relationship,
          savedAt: userRiotAccountLinks.createdAt,
        })
        .from(userRiotAccountLinks)
        .innerJoin(
          riotAccounts,
          eq(userRiotAccountLinks.riotAccountId, riotAccounts.id),
        )
        .where(
          and(
            eq(userRiotAccountLinks.userId, userId),
            eq(riotAccounts.lifecycleState, "active"),
            inArray(userRiotAccountLinks.relationship, ["saved", "followed"]),
          ),
        )
        .orderBy(desc(userRiotAccountLinks.createdAt))
        .limit(500);
      if (rows.length === 0) return [];

      const platformRows = await db
        .select({
          riotAccountId: riotPlatformAccounts.riotAccountId,
          platform: riotPlatformAccounts.platform,
        })
        .from(riotPlatformAccounts)
        .where(
          inArray(
            riotPlatformAccounts.riotAccountId,
            rows.map(({ riotAccountId }) => riotAccountId),
          ),
        );
      const platformsByAccount = new Map<string, SavedPlayer["platforms"]>();
      for (const platformRow of platformRows) {
        const values = platformsByAccount.get(platformRow.riotAccountId) ?? [];
        values.push(platformRow.platform);
        platformsByAccount.set(platformRow.riotAccountId, values);
      }

      return rows.map((row) => ({
        playerId: row.playerId,
        currentRiotId: { gameName: row.gameName, tagLine: row.tagLine },
        platforms: platformsByAccount.get(row.riotAccountId) ?? [],
        relationship: row.relationship === "followed" ? "followed" : "saved",
        savedAt: row.savedAt.toISOString(),
      }));
    },

    async savePlayer(userId, playerId, request) {
      await requireActiveUser(userId);
      const [riotAccount] = await db
        .select({ id: riotAccounts.id })
        .from(riotAccounts)
        .where(
          and(
            eq(riotAccounts.publicId, playerId),
            eq(riotAccounts.lifecycleState, "active"),
          ),
        )
        .limit(1);
      if (!riotAccount) throw new AccountRepositoryNotFoundError("player");

      const [existing] = await db
        .select({ relationship: userRiotAccountLinks.relationship })
        .from(userRiotAccountLinks)
        .where(
          and(
            eq(userRiotAccountLinks.userId, userId),
            eq(userRiotAccountLinks.riotAccountId, riotAccount.id),
          ),
        )
        .limit(1);
      if (existing?.relationship === "owned") {
        throw new AccountRepositoryConflictError("ownership_protected");
      }

      const now = new Date();
      await db
        .insert(userRiotAccountLinks)
        .values({
          userId,
          riotAccountId: riotAccount.id,
          relationship: request.relationship,
          evidenceType: "none",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            userRiotAccountLinks.userId,
            userRiotAccountLinks.riotAccountId,
          ],
          set: {
            relationship: request.relationship,
            evidenceType: "none",
            evidenceReference: null,
            verifiedAt: null,
            revokedAt: null,
            updatedAt: now,
          },
          setWhere: ne(userRiotAccountLinks.relationship, "owned"),
        });
      return readSavedPlayer(userId, playerId);
    },

    async removeSavedPlayer(userId, playerId) {
      await db
        .delete(userRiotAccountLinks)
        .where(
          and(
            eq(userRiotAccountLinks.userId, userId),
            inArray(userRiotAccountLinks.relationship, ["saved", "followed"]),
            inArray(
              userRiotAccountLinks.riotAccountId,
              db
                .select({ id: riotAccounts.id })
                .from(riotAccounts)
                .where(eq(riotAccounts.publicId, playerId)),
            ),
          ),
        );
    },

    async listSavedMatchups(userId) {
      await requireActiveUser(userId);
      const rows = await db
        .select()
        .from(savedMatchups)
        .where(eq(savedMatchups.userId, userId))
        .orderBy(desc(savedMatchups.createdAt))
        .limit(500);
      return rows.map((row) => ({
        championId: row.championId,
        opponentChampionId: row.opponentChampionId,
        role: row.role,
        savedAt: row.createdAt.toISOString(),
      }));
    },

    async saveMatchup(userId, request) {
      await requireActiveUser(userId);
      const [row] = await db
        .insert(savedMatchups)
        .values({ userId, ...request })
        .onConflictDoUpdate({
          target: [
            savedMatchups.userId,
            savedMatchups.championId,
            savedMatchups.opponentChampionId,
            savedMatchups.role,
          ],
          set: { role: request.role },
        })
        .returning();
      if (!row) throw new Error("Saved matchup insertion returned no row.");
      return {
        championId: row.championId,
        opponentChampionId: row.opponentChampionId,
        role: row.role,
        savedAt: row.createdAt.toISOString(),
      };
    },

    async removeSavedMatchup(userId, params) {
      await db
        .delete(savedMatchups)
        .where(
          and(
            eq(savedMatchups.userId, userId),
            eq(savedMatchups.championId, params.championId),
            eq(savedMatchups.opponentChampionId, params.opponentChampionId),
            eq(savedMatchups.role, params.role),
          ),
        );
    },

    async listDevices(userId) {
      await requireActiveUser(userId);
      const rows = await db
        .select({
          deviceId: applicationDevices.publicId,
          displayName: applicationDevices.displayName,
          createdAt: applicationDevices.createdAt,
          lastSeenAt: applicationDevices.lastSeenAt,
        })
        .from(applicationDevices)
        .where(
          and(
            eq(applicationDevices.userId, userId),
            isNull(applicationDevices.revokedAt),
          ),
        )
        .orderBy(desc(applicationDevices.createdAt))
        .limit(100);
      return rows.map((row) => ({
        deviceId: row.deviceId,
        displayName: row.displayName,
        createdAt: row.createdAt.toISOString(),
        lastSeenAt: row.lastSeenAt?.toISOString() ?? null,
      }));
    },

    async revokeDevice(userId, deviceId, now = new Date()) {
      await requireActiveUser(userId);
      await db
        .update(applicationDevices)
        .set({ revokedAt: now })
        .where(
          and(
            eq(applicationDevices.userId, userId),
            eq(applicationDevices.publicId, deviceId),
            isNull(applicationDevices.revokedAt),
          ),
        );
    },
  };
}
