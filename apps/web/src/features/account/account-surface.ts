export type AccountScope =
  | "overview"
  | "saved-players"
  | "saved-matchups"
  | "progress"
  | "goals"
  | "explanations"
  | "preferences"
  | "devices"
  | "privacy";

const scopeEndpoints: Record<AccountScope, string | null> = {
  overview: null,
  "saved-players": "/api/account/saved-players",
  "saved-matchups": "/api/account/saved-matchups",
  progress: "/api/account/analysis",
  goals: "/api/account/analysis",
  explanations: "/api/account/analysis",
  preferences: null,
  devices: "/api/account/devices",
  privacy: null,
};

export function endpointForAccountScope(scope: AccountScope): string | null {
  return scopeEndpoints[scope];
}

export function safeAccountError(
  status: number,
): "signed_out" | "rate_limited" | "unavailable" | "error" {
  if (status === 401) return "signed_out";
  if (status === 429) return "rate_limited";
  if (status === 503) return "unavailable";
  return "error";
}
