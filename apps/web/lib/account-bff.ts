import { readAuthRuntimeConfig } from "./auth-config";
import { resolveRealDataApiBaseUrl } from "./real-data-config";

type Environment = Record<string, string | undefined>;

export type AccountBffConfig =
  | { mode: "disabled" }
  | { mode: "enabled"; apiBaseUrl: string; webOrigin: string };

const sessionCookieNames = new Set([
  "authjs.session-token",
  "__Secure-authjs.session-token",
]);
const matchupRoles = new Set(["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]);

export function readAccountBffConfig(
  env: Environment = process.env,
): AccountBffConfig {
  const mode = env.ACCOUNT_BFF_MODE?.trim() || "disabled";
  if (mode === "disabled") return { mode: "disabled" };
  if (mode !== "enabled") {
    throw new Error("ACCOUNT_BFF_MODE must be disabled or enabled.");
  }

  const auth = readAuthRuntimeConfig(env);
  if (auth.mode !== "email") {
    throw new Error("ACCOUNT_BFF_MODE=enabled requires AUTH_MODE=email.");
  }

  return {
    mode: "enabled",
    apiBaseUrl: resolveRealDataApiBaseUrl(env.SUMMONSTATS_API_BASE_URL),
    webOrigin: auth.authUrl,
  };
}

export function selectForwardableSessionCookie(
  cookieHeader: string | null,
): string | null {
  if (!cookieHeader || cookieHeader.length > 8_192) return null;
  const matches: Array<{ name: string; rawValue: string }> = [];
  for (const segment of cookieHeader.split(";")) {
    const separator = segment.indexOf("=");
    if (separator < 1) continue;
    const name = segment.slice(0, separator).trim();
    if (!sessionCookieNames.has(name)) continue;
    const rawValue = segment.slice(separator + 1).trim();
    let token: string;
    try {
      token = decodeURIComponent(rawValue);
    } catch {
      return null;
    }
    if (
      token.length < 16 ||
      token.length > 512 ||
      !/^[A-Za-z0-9._~-]+$/.test(token)
    ) {
      return null;
    }
    matches.push({ name, rawValue });
  }
  if (matches.length !== 1) return null;
  return `${matches[0]!.name}=${matches[0]!.rawValue}`;
}

export function expiredSessionCookie(sessionCookie: string): string | null {
  const separator = sessionCookie.indexOf("=");
  const name = separator > 0 ? sessionCookie.slice(0, separator) : "";
  if (!sessionCookieNames.has(name)) return null;
  const secure = name.startsWith("__Secure-") ? "; Secure" : "";
  return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`;
}

export function resolveAccountUpstreamPath(
  method: string,
  segments: readonly string[],
): string | null {
  if (method === "GET" && segments.length === 0) return "/v1/account";
  if (
    method === "PATCH" &&
    segments.length === 1 &&
    segments[0] === "preferences"
  ) {
    return "/v1/account/preferences";
  }
  if (
    method === "POST" &&
    segments.length === 1 &&
    segments[0] === "privacy-requests"
  ) {
    return "/v1/account/privacy-requests";
  }
  if (
    method === "GET" &&
    segments.length === 3 &&
    segments[0] === "privacy-requests" &&
    /^prq_[A-Za-z0-9_-]{8,64}$/.test(segments[1] ?? "") &&
    segments[2] === "export"
  ) {
    return `/v1/account/privacy-requests/${segments[1]}/export`;
  }
  if (
    method === "GET" &&
    segments.length === 1 &&
    segments[0] === "riot-ownership-capability"
  ) {
    return "/v1/account/riot-ownership-capability";
  }
  if (method === "GET" && segments.length === 1 && segments[0] === "analysis") {
    return "/v1/account/analysis";
  }
  if (
    method === "POST" &&
    segments.length === 2 &&
    segments[0] === "analysis" &&
    segments[1] === "explanations"
  ) {
    return "/v1/account/analysis/explanations";
  }
  if (
    method === "POST" &&
    segments.length === 2 &&
    segments[0] === "analysis" &&
    segments[1] === "goals"
  ) {
    return "/v1/account/analysis/goals";
  }
  if (
    method === "PATCH" &&
    segments.length === 3 &&
    segments[0] === "analysis" &&
    segments[1] === "goals" &&
    /^gol_[A-Za-z0-9_-]{8,64}$/.test(segments[2] ?? "")
  ) {
    return `/v1/account/analysis/goals/${segments[2]}`;
  }
  if (method === "POST" && segments.length === 1 && segments[0] === "logout") {
    return "/v1/account/logout";
  }
  if (method === "GET" && segments.length === 1 && segments[0] === "devices") {
    return "/v1/account/devices";
  }
  if (
    method === "DELETE" &&
    segments.length === 2 &&
    segments[0] === "devices" &&
    /^dev_[A-Za-z0-9_-]{8,64}$/.test(segments[1] ?? "")
  ) {
    return `/v1/account/devices/${segments[1]}`;
  }
  if (
    method === "GET" &&
    segments.length === 1 &&
    segments[0] === "saved-players"
  ) {
    return "/v1/account/saved-players";
  }
  if (
    (method === "PUT" || method === "DELETE") &&
    segments.length === 2 &&
    segments[0] === "saved-players" &&
    /^ply_[A-Za-z0-9_-]{8,64}$/.test(segments[1] ?? "")
  ) {
    return `/v1/account/saved-players/${segments[1]}`;
  }
  if (
    (method === "GET" || method === "PUT") &&
    segments.length === 1 &&
    segments[0] === "saved-matchups"
  ) {
    return "/v1/account/saved-matchups";
  }
  if (
    method === "DELETE" &&
    segments.length === 4 &&
    segments[0] === "saved-matchups" &&
    /^[1-9][0-9]*$/.test(segments[1] ?? "") &&
    matchupRoles.has(segments[2] ?? "") &&
    /^[1-9][0-9]*$/.test(segments[3] ?? "")
  ) {
    return `/v1/account/saved-matchups/${segments[1]}/${segments[2]}/${segments[3]}`;
  }
  return null;
}

export function isAllowedAccountMutationOrigin(
  method: string,
  origin: string | null,
  secFetchSite: string | null,
  webOrigin: string,
) {
  if (method === "GET") return true;
  return (
    origin === webOrigin &&
    (secFetchSite === null || secFetchSite === "same-origin")
  );
}
