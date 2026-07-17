import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { databaseSchema } from "./schema";

export type SummonStatsDatabase = PostgresJsDatabase<typeof databaseSchema>;

export interface DatabaseRuntime {
  db: SummonStatsDatabase;
  close: () => Promise<void>;
}

export function parseDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error("DATABASE_URL is required for database-backed runtimes.");
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be an absolute PostgreSQL URL.");
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL must use postgres:// or postgresql://.");
  }

  if (!url.hostname || !url.pathname || url.pathname === "/") {
    throw new Error("DATABASE_URL must include a host and database name.");
  }

  if (url.hash) {
    throw new Error("DATABASE_URL must not include a fragment.");
  }

  return value;
}

export function createDatabaseRuntime(databaseUrl: string): DatabaseRuntime {
  const validatedUrl = parseDatabaseUrl(databaseUrl);
  const client = postgres(validatedUrl, {
    max: 10,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
  });

  return {
    db: drizzle(client, { schema: databaseSchema }),
    close: async () => client.end({ timeout: 5 }),
  };
}
