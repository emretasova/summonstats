import { describe, expect, it, vi } from "vitest";

import {
  AccountExportStorageError,
  assertPrivateObjectKey,
  createSupabasePrivateObjectStore,
  parseSupabasePrivateObjectStoreConfig,
} from "./object-store";

const config = {
  baseUrl: "https://project.supabase.co",
  bucket: "account-exports",
  serviceRoleKey: "fixture-service-role-key-value",
};

describe("private account export object store", () => {
  it("requires a clean TLS origin, private bucket name, and service credential", () => {
    expect(parseSupabasePrivateObjectStoreConfig(config, "production")).toEqual(
      config,
    );
    expect(() =>
      parseSupabasePrivateObjectStoreConfig(
        { ...config, baseUrl: "http://remote.example.com" },
        "production",
      ),
    ).toThrow(/HTTPS/);
    expect(() =>
      parseSupabasePrivateObjectStoreConfig({ ...config, serviceRoleKey: "" }),
    ).toThrow(/SERVICE_KEY/);
  });

  it("writes, reads, and idempotently deletes only bounded private objects", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(Buffer.from("encrypted"), {
          status: 200,
          headers: { "content-length": "9" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    const store = createSupabasePrivateObjectStore(config, fetcher);
    await store.put("account-exports/prq_fixture.ssae", Buffer.from("sealed"));
    await expect(
      store.get("account-exports/prq_fixture.ssae"),
    ).resolves.toEqual(Buffer.from("encrypted"));
    await expect(
      store.delete("account-exports/prq_fixture.ssae"),
    ).resolves.toBeUndefined();
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      headers: expect.objectContaining({ "x-upsert": "true" }),
    });
    expect(JSON.stringify(fetcher.mock.calls)).not.toContain("sealed");
  });

  it("rejects traversal and reduces remote failures to a safe error", async () => {
    expect(() => assertPrivateObjectKey("../secret")).toThrow();
    const store = createSupabasePrivateObjectStore(
      config,
      vi.fn<typeof fetch>(async () =>
        Promise.resolve(
          new Response("unsafe-upstream-detail", { status: 500 }),
        ),
      ),
    );
    const failure = await store
      .get("account-exports/fixture.ssae")
      .catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(AccountExportStorageError);
    expect(String(failure)).not.toContain("unsafe-upstream-detail");
  });
});
