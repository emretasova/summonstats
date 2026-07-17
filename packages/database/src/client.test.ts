import { describe, expect, it } from "vitest";

import { parseDatabaseUrl } from "./client";

describe("database runtime configuration", () => {
  it("fails closed when DATABASE_URL is absent", () => {
    expect(() => parseDatabaseUrl(undefined)).toThrow(/required/i);
  });

  it("accepts PostgreSQL URLs without logging or connecting", () => {
    expect(
      parseDatabaseUrl(
        "postgresql://user:secret@db.example.com/summonstats?sslmode=require",
      ),
    ).toBe(
      "postgresql://user:secret@db.example.com/summonstats?sslmode=require",
    );
  });

  it("rejects non-PostgreSQL and host-only URLs", () => {
    expect(() =>
      parseDatabaseUrl("https://db.example.com/summonstats"),
    ).toThrow(/postgres/i);
    expect(() => parseDatabaseUrl("postgresql://db.example.com")).toThrow(
      /database name/i,
    );
  });
});
