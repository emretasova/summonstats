import { describe, expect, it } from "vitest";

import {
  expiredSessionCookie,
  isAllowedAccountMutationOrigin,
  readAccountBffConfig,
  resolveAccountUpstreamPath,
  selectForwardableSessionCookie,
} from "./account-bff";

const enabledEnvironment = {
  ACCOUNT_BFF_MODE: "enabled",
  AUTH_MODE: "email",
  AUTH_URL: "https://app.example.com",
  AUTH_SECRET: "a".repeat(32),
  AUTH_RESEND_KEY: "re_test_key_1234567890",
  AUTH_EMAIL_FROM: "login@example.com",
  DATABASE_URL: "postgresql://localhost:5432/summonstats",
  SUMMONSTATS_API_BASE_URL: "https://api.example.com",
};

describe("account BFF configuration", () => {
  it("defaults to disabled and requires complete email auth when enabled", () => {
    expect(readAccountBffConfig({})).toEqual({ mode: "disabled" });
    expect(readAccountBffConfig(enabledEnvironment)).toEqual({
      mode: "enabled",
      apiBaseUrl: "https://api.example.com",
      webOrigin: "https://app.example.com",
    });
    expect(() => readAccountBffConfig({ ACCOUNT_BFF_MODE: "enabled" })).toThrow(
      /AUTH_MODE=email/,
    );
  });

  it("forwards only one valid Auth.js database-session cookie", () => {
    expect(
      selectForwardableSessionCookie(
        "theme=dark; authjs.session-token=valid-session-token-1234",
      ),
    ).toBe("authjs.session-token=valid-session-token-1234");
    expect(
      selectForwardableSessionCookie(
        "authjs.session-token=first-session-token; __Secure-authjs.session-token=second-session-token",
      ),
    ).toBeNull();
    expect(
      selectForwardableSessionCookie("other.session-token=not-forwarded"),
    ).toBeNull();
    expect(
      expiredSessionCookie(
        "__Secure-authjs.session-token=valid-session-token-1234",
      ),
    ).toContain("Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure");
  });

  it("allowlists exact account methods and paths", () => {
    expect(resolveAccountUpstreamPath("GET", [])).toBe("/v1/account");
    expect(
      resolveAccountUpstreamPath("PUT", [
        "saved-players",
        "ply_01JZ8WQ4H8N5V2K3",
      ]),
    ).toBe("/v1/account/saved-players/ply_01JZ8WQ4H8N5V2K3");
    expect(
      resolveAccountUpstreamPath("DELETE", [
        "saved-matchups",
        "103",
        "MIDDLE",
        "238",
      ]),
    ).toBe("/v1/account/saved-matchups/103/MIDDLE/238");
    expect(resolveAccountUpstreamPath("POST", ["saved-players"])).toBeNull();
    expect(resolveAccountUpstreamPath("POST", ["logout"])).toBe(
      "/v1/account/logout",
    );
    expect(resolveAccountUpstreamPath("GET", ["devices"])).toBe(
      "/v1/account/devices",
    );
    expect(resolveAccountUpstreamPath("GET", ["analysis"])).toBe(
      "/v1/account/analysis",
    );
    expect(resolveAccountUpstreamPath("POST", ["analysis", "goals"])).toBe(
      "/v1/account/analysis/goals",
    );
    expect(
      resolveAccountUpstreamPath("POST", ["analysis", "explanations"]),
    ).toBe("/v1/account/analysis/explanations");
    expect(
      resolveAccountUpstreamPath("GET", ["analysis", "explanations"]),
    ).toBeNull();
    expect(
      resolveAccountUpstreamPath("PATCH", [
        "analysis",
        "goals",
        "gol_01JZ8WQ4H8N5V2K3",
      ]),
    ).toBe("/v1/account/analysis/goals/gol_01JZ8WQ4H8N5V2K3");
    expect(
      resolveAccountUpstreamPath("DELETE", [
        "analysis",
        "goals",
        "gol_01JZ8WQ4H8N5V2K3",
      ]),
    ).toBeNull();
    expect(
      resolveAccountUpstreamPath("GET", [
        "privacy-requests",
        "prq_01JZ8WQ4H8N5V2K3",
        "export",
      ]),
    ).toBe("/v1/account/privacy-requests/prq_01JZ8WQ4H8N5V2K3/export");
    expect(
      resolveAccountUpstreamPath("DELETE", ["devices", "dev_01JZ8WQ4H8N5V2K3"]),
    ).toBe("/v1/account/devices/dev_01JZ8WQ4H8N5V2K3");
    expect(resolveAccountUpstreamPath("GET", ["..", "admin"])).toBeNull();
  });

  it("requires exact same-origin mutation evidence", () => {
    expect(
      isAllowedAccountMutationOrigin(
        "PATCH",
        "https://app.example.com",
        "same-origin",
        "https://app.example.com",
      ),
    ).toBe(true);
    expect(
      isAllowedAccountMutationOrigin(
        "POST",
        "https://attacker.example",
        "cross-site",
        "https://app.example.com",
      ),
    ).toBe(false);
    expect(
      isAllowedAccountMutationOrigin(
        "GET",
        null,
        null,
        "https://app.example.com",
      ),
    ).toBe(true);
  });
});
