import { resolveRealDataApiBaseUrl } from "./real-data-config";

type Environment = Readonly<Record<string, string | undefined>>;

export interface LocalRiotWebConfig {
  apiBaseUrl: string;
}

export function readLocalRiotWebConfig(
  environment: Environment = process.env,
): LocalRiotWebConfig {
  if ((environment.LOCAL_RIOT_WEB_MODE?.trim() || "disabled") !== "enabled") {
    throw new Error("Local Riot web mode is disabled.");
  }
  if (environment.NODE_ENV === "production") {
    throw new Error("Local Riot web mode is forbidden in production.");
  }
  const apiBaseUrl = resolveRealDataApiBaseUrl(
    environment.SUMMONSTATS_API_BASE_URL,
  );
  const url = new URL(apiBaseUrl);
  if (!new Set(["localhost", "127.0.0.1", "[::1]"]).has(url.hostname)) {
    throw new Error("Local Riot web mode requires a loopback API origin.");
  }
  return { apiBaseUrl };
}

export function isLocalRiotWebConfigured(
  environment: Environment = process.env,
): boolean {
  try {
    readLocalRiotWebConfig(environment);
    return true;
  } catch {
    return false;
  }
}
