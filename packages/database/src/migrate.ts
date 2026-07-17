import { resolve } from "node:path";

import { migrate } from "drizzle-orm/postgres-js/migrator";

import { createDatabaseRuntime, parseDatabaseUrl } from "./client.js";

const databaseUrl = parseDatabaseUrl(process.env.DATABASE_URL);
const runtime = createDatabaseRuntime(databaseUrl);

try {
  await migrate(runtime.db, {
    migrationsFolder: resolve(import.meta.dirname, "../drizzle"),
  });
  process.stdout.write("SummonStats database migrations completed.\n");
} finally {
  await runtime.close();
}
