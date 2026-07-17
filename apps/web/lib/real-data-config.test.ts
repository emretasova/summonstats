import { describe, expect, it } from "vitest";

import {
  RealDataConfigurationError,
  resolveRealDataApiBaseUrl,
} from "./real-data-config";

describe("real data API configuration", () => {
  it("fails closed when the server-only API base is absent", () => {
    expect(() => resolveRealDataApiBaseUrl(undefined)).toThrow(
      RealDataConfigurationError,
    );
  });

  it("requires HTTPS outside local development", () => {
    expect(() => resolveRealDataApiBaseUrl("http://api.example.com")).toThrow(
      RealDataConfigurationError,
    );
    expect(resolveRealDataApiBaseUrl("http://127.0.0.1:3001")).toBe(
      "http://127.0.0.1:3001",
    );
  });

  it("accepts a clean HTTPS origin and rejects embedded request state", () => {
    expect(resolveRealDataApiBaseUrl("https://api.summonstats.example/")).toBe(
      "https://api.summonstats.example",
    );
    expect(() =>
      resolveRealDataApiBaseUrl(
        "https://user:secret@api.example.com/v1?debug=1",
      ),
    ).toThrow(RealDataConfigurationError);
  });
});
