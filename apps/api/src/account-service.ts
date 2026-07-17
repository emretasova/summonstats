import { createHash } from "node:crypto";

import {
  AccountPrivacyDeadLetterAlreadyResolvedError,
  AccountPrivacyDeadLetterForbiddenError,
  AccountPrivacyDeadLetterNotFoundError,
  AccountRepositoryConflictError,
  AccountRepositoryNotFoundError,
  AiExplanationOwnershipRequiredError,
  AiExplanationSourceNotFoundError,
  PersonalAnalysisNotFoundError,
  PersonalAnalysisOwnershipRequiredError as RepositoryPersonalAnalysisOwnershipRequiredError,
  type AccountPrivacyDeadLetterRepository,
  type AccountRepository,
  type AiExplanationRepository,
  type PersonalAnalysisRepository,
} from "@summonstats/database";

import {
  AccountMutationForbiddenError,
  AccountOperationConflictError,
  AccountResourceNotFoundError,
  PersonalAnalysisOwnershipRequiredError,
  type AccountMutationGuard,
  type AccountPrivacyOperationsService,
  type AccountService,
  type AccountSessionResolver,
  type PersonalAnalysisService,
} from "./account-boundaries.js";

const sessionCookieNames = new Set([
  "authjs.session-token",
  "__Secure-authjs.session-token",
]);

function translateRepositoryError(error: unknown): never {
  if (error instanceof AccountRepositoryNotFoundError) {
    throw new AccountResourceNotFoundError(error.resource);
  }
  if (error instanceof AccountRepositoryConflictError) {
    throw new AccountOperationConflictError(error.reason);
  }
  throw error;
}

async function withRepositoryErrors<Result>(
  operation: () => Promise<Result>,
): Promise<Result> {
  try {
    return await operation();
  } catch (error) {
    return translateRepositoryError(error);
  }
}

export function parseAuthSessionCookie(cookieHeader: string | undefined) {
  if (!cookieHeader || cookieHeader.length > 8_192) return null;
  const matches: string[] = [];
  for (const segment of cookieHeader.split(";")) {
    const separator = segment.indexOf("=");
    if (separator < 1) continue;
    const name = segment.slice(0, separator).trim();
    if (!sessionCookieNames.has(name)) continue;
    try {
      matches.push(decodeURIComponent(segment.slice(separator + 1).trim()));
    } catch {
      return null;
    }
  }

  if (matches.length !== 1) return null;
  const [token] = matches;
  if (
    !token ||
    token.length < 16 ||
    token.length > 512 ||
    !/^[A-Za-z0-9._~-]+$/.test(token)
  ) {
    return null;
  }
  return token;
}

export function createDatabaseAccountSessionResolver(
  repository: AccountRepository,
): AccountSessionResolver {
  return {
    async resolve(request) {
      if (request.authorization) return null;
      const sessionToken = parseAuthSessionCookie(request.cookie);
      if (!sessionToken) return null;
      const userId = await repository.resolveActiveSession(sessionToken);
      return userId ? { userId, sessionToken } : null;
    },
  };
}

export function createSameOriginAccountMutationGuard(
  allowedOrigin: string,
): AccountMutationGuard {
  return {
    assertAllowed(request) {
      if (request.origin !== allowedOrigin) {
        throw new AccountMutationForbiddenError();
      }
    },
  };
}

export function createDatabaseAccountService(
  repository: AccountRepository,
): AccountService {
  return {
    getSelf(userId) {
      return withRepositoryErrors(() => repository.getSelf(userId));
    },
    logout(userId, sessionToken) {
      return withRepositoryErrors(() =>
        repository.revokeCurrentSession(userId, sessionToken),
      );
    },
    updatePreferences(userId, patch) {
      return withRepositoryErrors(() =>
        repository.updatePreferences(userId, patch),
      );
    },
    requestPrivacyOperation(userId, request, idempotencyKey) {
      const idempotencyKeyHash = createHash("sha256")
        .update(
          JSON.stringify([
            "account-privacy-v1",
            userId,
            request.requestType,
            idempotencyKey,
          ]),
        )
        .digest("hex");
      return withRepositoryErrors(() =>
        repository.requestPrivacyOperation({
          userId,
          requestType: request.requestType,
          idempotencyKeyHash,
        }),
      );
    },
    listSavedPlayers(userId) {
      return withRepositoryErrors(() => repository.listSavedPlayers(userId));
    },
    savePlayer(userId, playerId, request) {
      return withRepositoryErrors(() =>
        repository.savePlayer(userId, playerId, request),
      );
    },
    removeSavedPlayer(userId, playerId) {
      return withRepositoryErrors(() =>
        repository.removeSavedPlayer(userId, playerId),
      );
    },
    listSavedMatchups(userId) {
      return withRepositoryErrors(() => repository.listSavedMatchups(userId));
    },
    saveMatchup(userId, request) {
      return withRepositoryErrors(() =>
        repository.saveMatchup(userId, request),
      );
    },
    removeSavedMatchup(userId, params) {
      return withRepositoryErrors(() =>
        repository.removeSavedMatchup(userId, params),
      );
    },
    listDevices(userId) {
      return withRepositoryErrors(() => repository.listDevices(userId));
    },
    revokeDevice(userId, deviceId) {
      return withRepositoryErrors(() =>
        repository.revokeDevice(userId, deviceId),
      );
    },
  };
}

export function createDatabaseAccountPrivacyOperationsService(
  repository: AccountPrivacyDeadLetterRepository,
): AccountPrivacyOperationsService {
  return {
    async replayDeadLetter(actorUserId, deadLetterId, request) {
      try {
        const replay = await repository.replay({
          actorUserId,
          deadLetterId,
          reason: request.reason,
        });
        return {
          deadLetterId: replay.deadLetterId,
          requestId: replay.requestId,
          state: "queued",
        };
      } catch (error) {
        if (error instanceof AccountPrivacyDeadLetterForbiddenError) {
          throw new AccountMutationForbiddenError();
        }
        if (error instanceof AccountPrivacyDeadLetterNotFoundError) {
          throw new AccountResourceNotFoundError("dead_letter");
        }
        if (error instanceof AccountPrivacyDeadLetterAlreadyResolvedError) {
          throw new AccountOperationConflictError(
            "dead_letter_already_resolved",
          );
        }
        throw error;
      }
    },
  };
}

export function createDatabasePersonalAnalysisService(
  repository: PersonalAnalysisRepository,
  aiExplanationRepository: AiExplanationRepository,
): PersonalAnalysisService {
  async function translate<Result>(operation: () => Promise<Result>) {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof RepositoryPersonalAnalysisOwnershipRequiredError) {
        throw new PersonalAnalysisOwnershipRequiredError();
      }
      if (error instanceof AiExplanationOwnershipRequiredError) {
        throw new PersonalAnalysisOwnershipRequiredError();
      }
      if (error instanceof PersonalAnalysisNotFoundError) {
        throw new AccountResourceNotFoundError(error.resource);
      }
      if (error instanceof AiExplanationSourceNotFoundError) {
        throw new AccountResourceNotFoundError(error.resource);
      }
      throw error;
    }
  }

  return {
    list(userId) {
      return translate(() => repository.listForOwner(userId));
    },
    createGoal(userId, request) {
      return translate(() => repository.createGoal(userId, request));
    },
    updateGoal(userId, goalId, request) {
      return translate(() => repository.updateGoal(userId, goalId, request));
    },
    requestExplanation(userId, request) {
      return translate(() =>
        aiExplanationRepository.requestExplanation(userId, request),
      );
    },
  };
}
