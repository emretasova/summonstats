import { describe, expect, it, vi } from "vitest";

import {
  createStructuredHttpProvider,
  StructuredHttpProviderError,
} from "./http-provider";
import {
  canonicalExplanationRequest,
  validProviderOutput,
} from "./test-fixtures";

const token = "server-only-provider-token";

describe("structured HTTP provider", () => {
  it("sends only the canonical request to an exact allowlisted HTTPS origin", async () => {
    const fetchImplementation = vi.fn(
      async (_url: URL | RequestInfo, init?: RequestInit) => {
        void _url;
        void init;
        return new Response(
          JSON.stringify({
            output: validProviderOutput("en"),
            usage: { inputTokens: 10, outputTokens: 20, costMicros: 30 },
          }),
          { headers: { "content-type": "application/json" } },
        );
      },
    );
    const adapter = createStructuredHttpProvider({
      providerId: "test",
      modelId: "structured-model",
      endpoint: "https://provider.example/v1/explain",
      allowedOrigins: ["https://provider.example"],
      authorizationToken: token,
      fetchImplementation,
    });
    const result = await adapter.generate(canonicalExplanationRequest(), {
      signal: new AbortController().signal,
      maxOutputTokens: 400,
    });

    const init = fetchImplementation.mock.calls[0]![1] as RequestInit;
    expect(init.headers).toMatchObject({ Authorization: `Bearer ${token}` });
    expect(String(init.body)).not.toMatch(/subjectHash|email|puuid/i);
    expect(result.usage.costMicros).toBe(30);
  });

  it.each([
    ["http://provider.example/v1", ["http://provider.example"]],
    ["https://provider.example/v1", ["https://other.example"]],
    ["https://user:pass@provider.example/v1", ["https://provider.example"]],
  ])("rejects unsafe endpoint configuration", (endpoint, allowedOrigins) => {
    expect(() =>
      createStructuredHttpProvider({
        providerId: "test",
        modelId: "model",
        endpoint,
        allowedOrigins,
        authorizationToken: token,
      }),
    ).toThrow(StructuredHttpProviderError);
  });

  it("rejects non-JSON and oversized responses before parsing", async () => {
    const common = {
      providerId: "test",
      modelId: "model",
      endpoint: "https://provider.example/v1",
      allowedOrigins: ["https://provider.example"],
      authorizationToken: token,
      maximumResponseBytes: 1_024,
    };
    const nonJson = createStructuredHttpProvider({
      ...common,
      fetchImplementation: async () =>
        new Response("ok", { headers: { "content-type": "text/plain" } }),
    });
    const oversized = createStructuredHttpProvider({
      ...common,
      fetchImplementation: async () =>
        new Response("x".repeat(1_025), {
          headers: { "content-type": "application/json" },
        }),
    });
    const context = {
      signal: new AbortController().signal,
      maxOutputTokens: 1,
    };

    await expect(
      nonJson.generate(canonicalExplanationRequest(), context),
    ).rejects.toMatchObject({
      code: "invalid_content_type",
    });
    await expect(
      oversized.generate(canonicalExplanationRequest(), context),
    ).rejects.toMatchObject({
      code: "response_too_large",
    });
  });

  it("rejects provider-controlled envelope fields and invalid usage", async () => {
    const adapter = createStructuredHttpProvider({
      providerId: "test",
      modelId: "model",
      endpoint: "https://provider.example/v1",
      allowedOrigins: ["https://provider.example"],
      authorizationToken: token,
      fetchImplementation: async () =>
        new Response(
          JSON.stringify({
            output: validProviderOutput("en"),
            usage: { inputTokens: 1, outputTokens: 1, costMicros: -1 },
            debug: "not accepted",
          }),
          { headers: { "content-type": "application/json" } },
        ),
    });

    await expect(
      adapter.generate(canonicalExplanationRequest(), {
        signal: new AbortController().signal,
        maxOutputTokens: 1,
      }),
    ).rejects.toMatchObject({ code: "invalid_envelope" });
  });
});
