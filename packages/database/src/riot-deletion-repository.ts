import { createHash } from "node:crypto";

import { and, eq, inArray } from "drizzle-orm";

import type { SummonStatsDatabase } from "./client";
import {
  auditLogs,
  deletionRequests,
  jobRuns,
  riotAccounts,
  suppressionTombstones,
} from "./schema";

export interface VerifiedRiotDeletionResult {
  requestId: string;
  state: "completed" | "rebuilding";
  suppressed: true;
  rebuildScheduled: boolean;
}

export interface RiotDeletionRepository {
  executeVerifiedDeletion(input: {
    subjectLookupHash: string;
    requestSource: "riot_gdpr" | "verified_owner_request";
    verificationReference: string;
    now?: Date;
  }): Promise<VerifiedRiotDeletionResult>;
  isSuppressed(subjectLookupHash: string): Promise<boolean>;
  completeRebuild(requestId: string, now?: Date): Promise<void>;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function suppressionHash(subjectLookupHash: string) {
  return digest(`riot-account-suppression-v1:${subjectLookupHash}`);
}

function assertLookupHash(value: string) {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new Error("Riot deletion subject lookup hash is invalid.");
  }
}

function assertVerificationReference(value: string) {
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(value)) {
    throw new Error("Riot deletion verification reference is invalid.");
  }
}

export function createRiotDeletionRepository(
  db: SummonStatsDatabase,
): RiotDeletionRepository {
  return {
    async executeVerifiedDeletion(input) {
      assertLookupHash(input.subjectLookupHash);
      assertVerificationReference(input.verificationReference);
      const now = input.now ?? new Date();
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(deletionRequests)
          .where(
            and(
              eq(deletionRequests.subjectLookupHash, input.subjectLookupHash),
              inArray(deletionRequests.status, [
                "requested",
                "suppressed",
                "purging",
                "rebuilding",
                "completed",
              ]),
            ),
          )
          .limit(1);
        if (existing) {
          return {
            requestId: existing.publicId,
            state: existing.status === "completed" ? "completed" : "rebuilding",
            suppressed: true as const,
            rebuildScheduled: existing.status !== "completed",
          };
        }

        const [request] = await tx
          .insert(deletionRequests)
          .values({
            requestSource: input.requestSource,
            subjectLookupHash: input.subjectLookupHash,
            verificationReference: input.verificationReference,
            status: "requested",
            requestedAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .returning();
        if (!request) throw new Error("Riot deletion request was not created.");
        await tx
          .insert(suppressionTombstones)
          .values({
            subjectTokenHash: suppressionHash(input.subjectLookupHash),
            reasonClass: "verified_riot_deletion",
            createdAt: now,
          })
          .onConflictDoNothing({
            target: suppressionTombstones.subjectTokenHash,
          });
        await tx
          .update(deletionRequests)
          .set({ status: "purging", updatedAt: now })
          .where(eq(deletionRequests.id, request.id));

        const [riotAccount] = await tx
          .select({ id: riotAccounts.id, publicId: riotAccounts.publicId })
          .from(riotAccounts)
          .where(eq(riotAccounts.puuidLookupHash, input.subjectLookupHash))
          .limit(1);
        let rebuildScheduled = false;
        if (riotAccount) {
          await tx
            .delete(riotAccounts)
            .where(eq(riotAccounts.id, riotAccount.id));
          await tx.insert(jobRuns).values({
            queue: "maintenance",
            jobType: "privacy.projection-rebuild",
            idempotencyKey: digest(
              `riot-deletion-projection-rebuild-v1:${request.publicId}:${riotAccount.publicId}`,
            ),
            trigger: "riot_deletion",
            priority: 25,
            subjectRef: riotAccount.publicId,
            sourceBudgetKey: request.publicId,
            methodVersion: "privacy-projection-rebuild-v1",
            queuedAt: now,
            createdAt: now,
            updatedAt: now,
          });
          rebuildScheduled = true;
        }
        const status = rebuildScheduled ? "rebuilding" : "completed";
        await tx
          .update(deletionRequests)
          .set({
            status,
            completedAt: rebuildScheduled ? null : now,
            updatedAt: now,
          })
          .where(eq(deletionRequests.id, request.id));
        await tx.insert(auditLogs).values({
          actorType: "system",
          action: "riot.privacy.deletion.executed",
          targetType: "deletion_request",
          targetRef: request.publicId,
          operationKey: digest(
            `riot-privacy-deletion-audit-v1:${request.publicId}`,
          ),
          metadata: {
            requestSource: input.requestSource,
            rebuildScheduled,
          },
          createdAt: now,
        });
        return {
          requestId: request.publicId,
          state: rebuildScheduled ? "rebuilding" : "completed",
          suppressed: true as const,
          rebuildScheduled,
        };
      });
    },

    async isSuppressed(subjectLookupHash) {
      assertLookupHash(subjectLookupHash);
      const [record] = await db
        .select({ id: suppressionTombstones.id })
        .from(suppressionTombstones)
        .where(
          eq(
            suppressionTombstones.subjectTokenHash,
            suppressionHash(subjectLookupHash),
          ),
        )
        .limit(1);
      return record !== undefined;
    },

    async completeRebuild(requestId, now = new Date()) {
      if (!/^drq_[A-Za-z0-9_-]{8,64}$/.test(requestId)) {
        throw new Error("Riot deletion request ID is invalid.");
      }
      await db.transaction(async (tx) => {
        const [job] = await tx
          .select({ id: jobRuns.id })
          .from(jobRuns)
          .where(
            and(
              eq(jobRuns.jobType, "privacy.projection-rebuild"),
              eq(jobRuns.sourceBudgetKey, requestId),
              eq(jobRuns.status, "succeeded"),
            ),
          )
          .limit(1);
        if (!job) throw new Error("Riot deletion rebuild is not complete.");
        const [completed] = await tx
          .update(deletionRequests)
          .set({ status: "completed", completedAt: now, updatedAt: now })
          .where(
            and(
              eq(deletionRequests.publicId, requestId),
              eq(deletionRequests.status, "rebuilding"),
            ),
          )
          .returning({ id: deletionRequests.id });
        if (!completed)
          throw new Error("Riot deletion request is not rebuilding.");
        await tx.insert(auditLogs).values({
          actorType: "system",
          action: "riot.privacy.deletion.rebuild_completed",
          targetType: "deletion_request",
          targetRef: requestId,
          operationKey: digest(
            `riot-privacy-deletion-rebuild-audit-v1:${requestId}`,
          ),
          metadata: { rebuildJobRunId: job.id },
          createdAt: now,
        });
      });
    },
  };
}
