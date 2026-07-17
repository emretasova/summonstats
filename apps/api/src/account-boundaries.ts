import type {
  AdminPrivacyDeadLetterReplayAccepted,
  AdminPrivacyDeadLetterReplayRequest,
  AccountDevice,
  AccountPreferences,
  AccountPreferencesPatch,
  AccountPrivacyRequest,
  AccountPrivacyRequestAccepted,
  AccountSelf,
  AiExplanationRequestAccepted,
  CreateAiExplanationRequest,
  CreateImprovementGoalRequest,
  ImprovementGoal,
  PersonalAnalysisList,
  SavedMatchup,
  SavedMatchupParams,
  SavedPlayer,
  SaveMatchupRequest,
  SavePlayerRequest,
  UpdateImprovementGoalRequest,
} from "@summonstats/contracts";

export interface AccountActor {
  userId: string;
  sessionToken: string;
}

export interface AccountSessionRequest {
  authorization?: string;
  cookie?: string;
}

export interface AccountSessionResolver {
  resolve(request: AccountSessionRequest): Promise<AccountActor | null>;
}

export interface AccountMutationRequest {
  origin?: string;
}

export interface AccountMutationGuard {
  assertAllowed(request: AccountMutationRequest): void;
}

export type AccountMutationOperation =
  | "preferences.update"
  | "privacy.request"
  | "player.save"
  | "player.remove"
  | "matchup.save"
  | "matchup.remove"
  | "device.revoke"
  | "analysis.goal.create"
  | "analysis.goal.update"
  | "analysis.explanation.create"
  | "privacy.dlq_replay";

export interface AccountMutationRateLimiter {
  consume(input: {
    userId: string;
    operation: AccountMutationOperation;
  }): Promise<void>;
}

export interface AccountService {
  getSelf(userId: string): Promise<AccountSelf>;
  logout(userId: string, sessionToken: string): Promise<void>;
  updatePreferences(
    userId: string,
    patch: AccountPreferencesPatch,
  ): Promise<AccountPreferences>;
  requestPrivacyOperation(
    userId: string,
    request: AccountPrivacyRequest,
    idempotencyKey: string,
  ): Promise<AccountPrivacyRequestAccepted>;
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
  revokeDevice(userId: string, deviceId: string): Promise<void>;
}

export interface AccountExportDownload {
  body: Buffer;
  filename: string;
  expiresAt: Date;
}

export interface AccountExportDownloadService {
  read(
    userId: string,
    requestId: string,
  ): Promise<AccountExportDownload | null>;
}

export interface AccountPrivacyOperationsService {
  replayDeadLetter(
    actorUserId: string,
    deadLetterId: string,
    request: AdminPrivacyDeadLetterReplayRequest,
  ): Promise<AdminPrivacyDeadLetterReplayAccepted>;
}

export interface PersonalAnalysisService {
  list(userId: string): Promise<PersonalAnalysisList>;
  createGoal(
    userId: string,
    request: CreateImprovementGoalRequest,
  ): Promise<ImprovementGoal>;
  updateGoal(
    userId: string,
    goalId: string,
    request: UpdateImprovementGoalRequest,
  ): Promise<ImprovementGoal>;
  requestExplanation(
    userId: string,
    request: CreateAiExplanationRequest,
  ): Promise<AiExplanationRequestAccepted>;
}

export class AccountDataUnavailableError extends Error {
  constructor() {
    super("Account data services are not configured.");
    this.name = "AccountDataUnavailableError";
  }
}

export class AccountResourceNotFoundError extends Error {
  constructor(
    readonly resource:
      "account" | "player" | "dead_letter" | "goal" | "finding" | "report",
  ) {
    super(`${resource} was not found.`);
    this.name = "AccountResourceNotFoundError";
  }
}

export class PersonalAnalysisOwnershipRequiredError extends Error {
  constructor() {
    super("Verified Riot ownership is required for personal analysis.");
    this.name = "PersonalAnalysisOwnershipRequiredError";
  }
}

export class AccountOperationConflictError extends Error {
  constructor(
    readonly reason:
      | "deletion_pending"
      | "ownership_protected"
      | "dead_letter_already_resolved",
  ) {
    super(`Account operation conflicts with ${reason}.`);
    this.name = "AccountOperationConflictError";
  }
}

export class AccountMutationForbiddenError extends Error {
  constructor() {
    super("Account mutation origin is not allowed.");
    this.name = "AccountMutationForbiddenError";
  }
}

export class AccountRateLimitUnavailableError extends Error {
  constructor() {
    super("Account mutation rate limiting is not configured.");
    this.name = "AccountRateLimitUnavailableError";
  }
}

export class AccountRateLimitExceededError extends Error {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super("Account mutation rate limit exceeded.");
    this.name = "AccountRateLimitExceededError";
    this.retryAfterSeconds = Number.isFinite(retryAfterSeconds)
      ? Math.min(86_400, Math.max(1, Math.ceil(retryAfterSeconds)))
      : 1;
  }
}

export const disabledAccountSessionResolver: AccountSessionResolver = {
  async resolve() {
    return null;
  },
};

export const disabledAccountMutationGuard: AccountMutationGuard = {
  assertAllowed() {
    throw new AccountMutationForbiddenError();
  },
};

export const disabledAccountMutationRateLimiter: AccountMutationRateLimiter = {
  async consume() {
    throw new AccountRateLimitUnavailableError();
  },
};

export const disabledAccountService: AccountService = {
  async getSelf() {
    throw new AccountDataUnavailableError();
  },
  async logout() {
    throw new AccountDataUnavailableError();
  },
  async updatePreferences() {
    throw new AccountDataUnavailableError();
  },
  async requestPrivacyOperation() {
    throw new AccountDataUnavailableError();
  },
  async listSavedPlayers() {
    throw new AccountDataUnavailableError();
  },
  async savePlayer() {
    throw new AccountDataUnavailableError();
  },
  async removeSavedPlayer() {
    throw new AccountDataUnavailableError();
  },
  async listSavedMatchups() {
    throw new AccountDataUnavailableError();
  },
  async saveMatchup() {
    throw new AccountDataUnavailableError();
  },
  async removeSavedMatchup() {
    throw new AccountDataUnavailableError();
  },
  async listDevices() {
    throw new AccountDataUnavailableError();
  },
  async revokeDevice() {
    throw new AccountDataUnavailableError();
  },
};

export const disabledAccountExportDownloadService: AccountExportDownloadService =
  {
    async read() {
      throw new AccountDataUnavailableError();
    },
  };

export const disabledAccountPrivacyOperationsService: AccountPrivacyOperationsService =
  {
    async replayDeadLetter() {
      throw new AccountDataUnavailableError();
    },
  };

export const disabledPersonalAnalysisService: PersonalAnalysisService = {
  async list() {
    throw new AccountDataUnavailableError();
  },
  async createGoal() {
    throw new AccountDataUnavailableError();
  },
  async updateGoal() {
    throw new AccountDataUnavailableError();
  },
  async requestExplanation() {
    throw new AccountDataUnavailableError();
  },
};
