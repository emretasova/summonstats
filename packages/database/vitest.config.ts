import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Every integration case applies the complete additive migration history
    // to an isolated in-memory PostgreSQL instance before exercising behavior.
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
