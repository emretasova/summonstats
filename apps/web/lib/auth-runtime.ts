import "server-only";

import { DrizzleAdapter } from "@auth/drizzle-adapter";
import {
  applicationUsers,
  authIdentities,
  authSessions,
  authVerificationTokens,
  createDatabaseRuntime,
} from "@summonstats/database";
import NextAuth from "next-auth";
import Resend from "next-auth/providers/resend";

import { readAuthRuntimeConfig } from "./auth-config";

type EmailAuthRuntime = ReturnType<typeof NextAuth>;

let cachedRuntime: EmailAuthRuntime | undefined;

export function getEmailAuthRuntime(): EmailAuthRuntime | null {
  const config = readAuthRuntimeConfig();
  if (config.mode === "disabled") return null;
  if (cachedRuntime) return cachedRuntime;

  const database = createDatabaseRuntime(config.databaseUrl);
  cachedRuntime = NextAuth({
    adapter: DrizzleAdapter(database.db, {
      usersTable: applicationUsers,
      accountsTable: authIdentities,
      sessionsTable: authSessions,
      verificationTokensTable: authVerificationTokens,
    }),
    basePath: "/api/auth",
    debug: false,
    providers: [
      Resend({
        apiKey: config.resendApiKey,
        from: config.emailFrom,
        maxAge: 15 * 60,
      }),
    ],
    secret: config.secret,
    session: {
      strategy: "database",
      maxAge: 30 * 24 * 60 * 60,
      updateAge: 24 * 60 * 60,
    },
    trustHost: true,
  });

  return cachedRuntime;
}
