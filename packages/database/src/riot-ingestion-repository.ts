import type { Platform } from "@summonstats/contracts/platform";
import type {
  NormalizedAccountIdentity,
  NormalizedMasteryEntry,
  NormalizedMatch,
  NormalizedRankEntry,
  NormalizedSummonerProfile,
  NormalizedTimeline,
} from "@summonstats/ingestion";
import type { ProtectedRestrictedIdentity } from "@summonstats/privacy";
import { getRegionalCluster } from "@summonstats/riot-api-client";
import { and, eq, inArray, isNull } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  championMasterySnapshots,
  normalizedItemPaths,
  normalizedMatches,
  normalizedMatchParticipants,
  normalizedTimelineEvents,
  rankSnapshots,
  riotAccounts,
  riotPlatformAccounts,
  sourceObjects,
  suppressionTombstones,
} from "./schema";

function assertProtected(
  value: ProtectedRestrictedIdentity,
  expectedLookupHash?: string,
) {
  if (
    !/^ssri1\./.test(value.ciphertext) ||
    !/^[a-f0-9]{64}$/.test(value.lookupHash) ||
    !Number.isInteger(value.keyVersion) ||
    value.keyVersion < 1 ||
    (expectedLookupHash !== undefined &&
      value.lookupHash !== expectedLookupHash)
  ) {
    throw new Error("Restricted identity envelope is invalid.");
  }
}

function sourceRefAt(refs: string[], index: number): string {
  const value = refs[index];
  if (!value || !/^[a-f0-9-]{36}$/i.test(value)) {
    throw new Error("Ingestion source-object reference is invalid.");
  }
  return value;
}

export function createRiotIngestionRepository(db: SummonStatsDatabase) {
  return {
    async isSuppressed(subjectLookupHash: string): Promise<boolean> {
      if (!/^[a-f0-9]{64}$/.test(subjectLookupHash)) {
        throw new Error("Suppression lookup hash is invalid.");
      }
      const [tombstone] = await db
        .select({ id: suppressionTombstones.id })
        .from(suppressionTombstones)
        .where(eq(suppressionTombstones.subjectTokenHash, subjectLookupHash))
        .limit(1);
      return tombstone !== undefined;
    },

    async persistPlayerRefresh(input: {
      platform: Platform;
      identity: NormalizedAccountIdentity;
      summoner: NormalizedSummonerProfile;
      ranks: NormalizedRankEntry[];
      masteries: NormalizedMasteryEntry[];
      protectedPuuid: ProtectedRestrictedIdentity;
      sourceObjectRefs: string[];
      observedAt: Date;
    }): Promise<{ playerRef: string }> {
      assertProtected(input.protectedPuuid, input.identity.subjectLookupHash);
      if (
        input.summoner.subjectLookupHash !== input.identity.subjectLookupHash
      ) {
        throw new Error("Normalized profile identities do not match.");
      }
      const rankSourceId = sourceRefAt(input.sourceObjectRefs, 2);
      const masterySourceId = sourceRefAt(input.sourceObjectRefs, 3);
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({
            id: riotAccounts.id,
            publicId: riotAccounts.publicId,
            state: riotAccounts.lifecycleState,
          })
          .from(riotAccounts)
          .where(
            eq(riotAccounts.puuidLookupHash, input.identity.subjectLookupHash),
          )
          .limit(1);
        if (existing?.state === "suppressed" || existing?.state === "deleted") {
          throw new Error("Riot subject lifecycle prevents ingestion.");
        }
        const accountId = existing?.id;
        const [account] = accountId
          ? await tx
              .update(riotAccounts)
              .set({
                puuidCiphertext: input.protectedPuuid.ciphertext,
                puuidKeyVersion: input.protectedPuuid.keyVersion,
                currentGameName: input.identity.currentGameName,
                currentTagLine: input.identity.currentTagLine,
                identityRefreshedAt: input.observedAt,
                updatedAt: input.observedAt,
              })
              .where(eq(riotAccounts.id, accountId))
              .returning({
                id: riotAccounts.id,
                publicId: riotAccounts.publicId,
              })
          : await tx
              .insert(riotAccounts)
              .values({
                publicId: `ply_${input.identity.subjectLookupHash.slice(0, 32)}`,
                puuidCiphertext: input.protectedPuuid.ciphertext,
                puuidLookupHash: input.protectedPuuid.lookupHash,
                puuidKeyVersion: input.protectedPuuid.keyVersion,
                currentGameName: input.identity.currentGameName,
                currentTagLine: input.identity.currentTagLine,
                identityRefreshedAt: input.observedAt,
              })
              .returning({
                id: riotAccounts.id,
                publicId: riotAccounts.publicId,
              });
        if (!account) throw new Error("Riot account was not persisted.");

        const [platformAccount] = await tx
          .insert(riotPlatformAccounts)
          .values({
            riotAccountId: account.id,
            platform: input.platform,
            profileIconId: input.summoner.profileIconId,
            summonerLevel: input.summoner.summonerLevel,
            lastResolvedAt: input.observedAt,
          })
          .onConflictDoUpdate({
            target: [
              riotPlatformAccounts.riotAccountId,
              riotPlatformAccounts.platform,
            ],
            set: {
              profileIconId: input.summoner.profileIconId,
              summonerLevel: input.summoner.summonerLevel,
              lastResolvedAt: input.observedAt,
              updatedAt: input.observedAt,
            },
          })
          .returning({ id: riotPlatformAccounts.id });
        if (!platformAccount) {
          throw new Error("Riot platform account was not persisted.");
        }

        if (input.ranks.length > 0) {
          await tx
            .insert(rankSnapshots)
            .values(
              input.ranks.map((rank) => ({
                platformAccountId: platformAccount.id,
                sourceObjectId: rankSourceId,
                queueId: rank.queueId,
                tier: rank.tier,
                division: rank.division,
                leaguePoints: rank.leaguePoints,
                wins: rank.wins,
                losses: rank.losses,
                observedAt: input.observedAt,
                sourceVersion: "normalized-profile-v1.0.0",
              })),
            )
            .onConflictDoNothing();
        }
        if (input.masteries.length > 0) {
          await tx
            .insert(championMasterySnapshots)
            .values(
              input.masteries.map((mastery) => ({
                platformAccountId: platformAccount.id,
                sourceObjectId: masterySourceId,
                championId: mastery.championId,
                championLevel: mastery.championLevel,
                championPoints: mastery.championPoints,
                lastPlayedAt: new Date(mastery.lastPlayAt),
                observedAt: input.observedAt,
                sourceVersion: "normalized-profile-v1.0.0",
              })),
            )
            .onConflictDoNothing();
        }
        await tx
          .update(sourceObjects)
          .set({
            parserStatus: "normalized",
            parserVersion: "normalized-profile-v1.0.0",
          })
          .where(inArray(sourceObjects.id, input.sourceObjectRefs));
        return { playerRef: account.publicId };
      });
    },

    async persistRankedMatch(input: {
      playerRef: string;
      match: NormalizedMatch;
      timeline: NormalizedTimeline;
      protectedMatchId: ProtectedRestrictedIdentity;
      dataDragonVersion: string | null;
      sourceObjectRefs: string[];
    }): Promise<"inserted" | "duplicate"> {
      assertProtected(input.protectedMatchId);
      if (
        input.match.riotMatchId !== input.timeline.riotMatchId ||
        input.match.queueId !== 420
      ) {
        throw new Error(
          "Normalized match/timeline identity or queue is invalid.",
        );
      }
      const matchSourceId = sourceRefAt(input.sourceObjectRefs, 0);
      const platform = input.match.platformId as Platform;
      return db.transaction(async (tx) => {
        const [player] = await tx
          .select({ id: riotAccounts.id })
          .from(riotAccounts)
          .where(
            and(
              eq(riotAccounts.publicId, input.playerRef),
              eq(riotAccounts.lifecycleState, "active"),
            ),
          )
          .limit(1);
        if (!player) throw new Error("Active ingestion player was not found.");
        const [match] = await tx
          .insert(normalizedMatches)
          .values({
            sourceObjectId: matchSourceId,
            riotMatchIdCiphertext: input.protectedMatchId.ciphertext,
            riotMatchIdLookupHash: input.protectedMatchId.lookupHash,
            riotMatchIdKeyVersion: input.protectedMatchId.keyVersion,
            platform,
            regionalCluster: getRegionalCluster(platform),
            queueId: 420,
            gameVersion: input.match.gameVersion,
            dataDragonVersion: input.dataDragonVersion,
            gameStartedAt: new Date(input.match.gameStartAt),
            gameEndedAt: new Date(input.match.gameEndAt),
            durationSeconds: input.match.durationSeconds,
            normalizationVersion: input.match.schemaVersion,
          })
          .onConflictDoNothing({
            target: normalizedMatches.riotMatchIdLookupHash,
          })
          .returning({ id: normalizedMatches.id });
        if (!match) {
          if (input.dataDragonVersion) {
            await tx
              .update(normalizedMatches)
              .set({ dataDragonVersion: input.dataDragonVersion })
              .where(
                and(
                  eq(
                    normalizedMatches.riotMatchIdLookupHash,
                    input.protectedMatchId.lookupHash,
                  ),
                  isNull(normalizedMatches.dataDragonVersion),
                ),
              );
          }
          return "duplicate";
        }

        const hashes = input.match.participants.map(
          (participant) => participant.subjectLookupHash,
        );
        const knownAccounts =
          hashes.length === 0
            ? []
            : await tx
                .select({
                  id: riotAccounts.id,
                  hash: riotAccounts.puuidLookupHash,
                })
                .from(riotAccounts)
                .where(inArray(riotAccounts.puuidLookupHash, hashes));
        const accountByHash = new Map(
          knownAccounts.map((account) => [account.hash, account.id]),
        );
        if (input.match.participants.length > 0) {
          await tx.insert(normalizedMatchParticipants).values(
            input.match.participants.map((participant) => ({
              matchId: match.id,
              participantId: participant.participantId,
              riotAccountId: accountByHash.get(participant.subjectLookupHash),
              subjectLookupHash: participant.subjectLookupHash,
              teamId: participant.teamId,
              championId: participant.championId,
              role: participant.role === "UNKNOWN" ? null : participant.role,
              win: participant.win,
              kills: participant.kills,
              deaths: participant.deaths,
              assists: participant.assists,
              creepScore: participant.creepScore,
              goldEarned: participant.goldEarned,
              visionScore: participant.visionScore,
              damageToChampions: participant.damageToChampions,
              itemIds: participant.itemIds,
              perkIds: participant.perkIds,
              normalizationVersion: input.match.schemaVersion,
            })),
          );
        }
        if (input.timeline.events.length > 0) {
          await tx.insert(normalizedTimelineEvents).values(
            input.timeline.events.map((event) => ({
              matchId: match.id,
              eventIndex: event.eventIndex,
              eventType: event.type,
              timestampMs: event.timestampMs,
              actorParticipantId: event.actorParticipantId,
              targetParticipantId: event.targetParticipantId,
              assistants: {
                participantIds: event.assistingParticipantIds,
              },
              itemId: event.itemId,
              beforeItemId: event.beforeItemId,
              afterItemId: event.afterItemId,
              teamId: event.teamId,
              objectiveType: event.objectiveType,
              normalizationVersion: input.timeline.schemaVersion,
            })),
          );
        }
        if (input.timeline.itemPaths.length > 0) {
          await tx.insert(normalizedItemPaths).values(
            input.timeline.itemPaths.map((path) => ({
              matchId: match.id,
              participantId: path.participantId,
              purchases: path.purchases,
              normalizationVersion: input.timeline.schemaVersion,
            })),
          );
        }
        await tx
          .update(sourceObjects)
          .set({
            parserStatus: "normalized",
            parserVersion: input.match.schemaVersion,
          })
          .where(inArray(sourceObjects.id, input.sourceObjectRefs));
        return "inserted";
      });
    },
  };
}
