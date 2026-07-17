import { parseDatabaseUrl } from "@summonstats/database";

export type AuthRuntimeConfig =
  | { mode: "disabled" }
  | {
      mode: "email";
      authUrl: string;
      databaseUrl: string;
      emailFrom: string;
      resendApiKey: string;
      secret: string;
    };

type Environment = Record<string, string | undefined>;

function required(env: Environment, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is required when AUTH_MODE=email.`);
  return value;
}

function parseAuthUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("AUTH_URL must be an absolute URL.");
  }

  const localHost = new Set(["127.0.0.1", "::1", "localhost"]).has(
    url.hostname,
  );
  if (url.protocol !== "https:" && !(localHost && url.protocol === "http:")) {
    throw new Error("AUTH_URL must use HTTPS outside localhost.");
  }

  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new Error(
      "AUTH_URL must be an origin without credentials, path, query, or fragment.",
    );
  }

  return url.origin;
}

function parseEmailFrom(value: string): string {
  const normalized = value.toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(normalized)) {
    throw new Error("AUTH_EMAIL_FROM must be a single email address.");
  }
  return normalized;
}

export function readAuthRuntimeConfig(
  env: Environment = process.env,
): AuthRuntimeConfig {
  const mode = env.AUTH_MODE?.trim() || "disabled";
  if (mode === "disabled") return { mode: "disabled" };
  if (mode !== "email") throw new Error("AUTH_MODE must be disabled or email.");

  const secret = required(env, "AUTH_SECRET");
  if (secret.length < 32)
    throw new Error("AUTH_SECRET must contain at least 32 characters.");

  const resendApiKey = required(env, "AUTH_RESEND_KEY");
  if (resendApiKey.length < 16) {
    throw new Error(
      "AUTH_RESEND_KEY does not meet the minimum configured length.",
    );
  }

  return {
    mode: "email",
    authUrl: parseAuthUrl(required(env, "AUTH_URL")),
    databaseUrl: parseDatabaseUrl(required(env, "DATABASE_URL")),
    emailFrom: parseEmailFrom(required(env, "AUTH_EMAIL_FROM")),
    resendApiKey,
    secret,
  };
}
