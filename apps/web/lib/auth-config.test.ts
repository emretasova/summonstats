import { describe, expect, it } from "vitest";

import { readAuthRuntimeConfig } from "./auth-config";

const readyEnvironment = {
  AUTH_MODE: "email",
  AUTH_SECRET: "s".repeat(32),
  AUTH_RESEND_KEY: "email-provider-fixture-key",
  AUTH_EMAIL_FROM: "NoReply@SummonStats.example",
  AUTH_URL: "https://summonstats.example",
  DATABASE_URL: "postgresql://db.example/summonstats?sslmode=require",
};

describe("Auth.js runtime configuration", () => {
  it("is disabled by default without requiring any secret", () => {
    expect(readAuthRuntimeConfig({})).toEqual({ mode: "disabled" });
  });

  it("accepts a complete server-only email configuration", () => {
    expect(readAuthRuntimeConfig(readyEnvironment)).toMatchObject({
      mode: "email",
      authUrl: "https://summonstats.example",
      emailFrom: "noreply@summonstats.example",
    });
  });

  it("fails closed for partial, weak, or unsafe activation", () => {
    expect(() => readAuthRuntimeConfig({ AUTH_MODE: "email" })).toThrow(
      /AUTH_SECRET/,
    );
    expect(() =>
      readAuthRuntimeConfig({ ...readyEnvironment, AUTH_SECRET: "short" }),
    ).toThrow(/32/);
    expect(() =>
      readAuthRuntimeConfig({
        ...readyEnvironment,
        AUTH_URL: "http://summonstats.example",
      }),
    ).toThrow(/HTTPS/);
    expect(() =>
      readAuthRuntimeConfig({
        ...readyEnvironment,
        AUTH_URL: "https://summonstats.example/login",
      }),
    ).toThrow(/origin/);
  });
});
