import { randomBytes } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  openAccountExport,
  parseAccountExportKeyring,
  sealAccountExport,
} from "./export-crypto";

function serializedKeyring() {
  return JSON.stringify({ 1: randomBytes(32).toString("base64") });
}

describe("account export envelope encryption", () => {
  it("round-trips authenticated bytes with versioned metadata", () => {
    const keyring = parseAccountExportKeyring(serializedKeyring(), "1");
    const plaintext = Buffer.from("compressed-account-export-fixture");
    const expiresAt = new Date(Date.now() + 60_000);
    const sealed = sealAccountExport(plaintext, {
      requestId: "prq_crypto_fixture_01",
      expiresAt,
      keyring,
    });

    expect(sealed.body).not.toContain(plaintext);
    expect(sealed.metadata).toMatchObject({ keyVersion: 1, expiresAt });
    expect(openAccountExport(sealed.body, sealed.metadata, keyring)).toEqual(
      plaintext,
    );
  });

  it("rejects tampering, expiry, and missing key versions", () => {
    const keyring = parseAccountExportKeyring(serializedKeyring(), "1");
    const expiresAt = new Date(Date.now() + 60_000);
    const sealed = sealAccountExport(Buffer.from("fixture"), {
      requestId: "prq_crypto_fixture_02",
      expiresAt,
      keyring,
    });
    sealed.body[sealed.body.length - 1] =
      (sealed.body[sealed.body.length - 1] ?? 0) ^ 1;
    expect(() =>
      openAccountExport(sealed.body, sealed.metadata, keyring),
    ).toThrow();
    expect(() =>
      openAccountExport(
        Buffer.from(sealed.body),
        sealed.metadata,
        keyring,
        new Date(expiresAt.getTime() + 1),
      ),
    ).toThrow(/expired/);
    expect(() =>
      openAccountExport(
        Buffer.from(sealed.body),
        { ...sealed.metadata, keyVersion: 2 },
        keyring,
      ),
    ).toThrow(/inconsistent/);
  });

  it("validates a canonical complete keyring without exposing key material", () => {
    expect(() => parseAccountExportKeyring("not-json", "1")).toThrow(
      /valid JSON/,
    );
    expect(() =>
      parseAccountExportKeyring(JSON.stringify({ 1: "short" }), "1"),
    ).toThrow(/invalid entry/);
    expect(() => parseAccountExportKeyring(serializedKeyring(), "2")).toThrow(
      /current account export key version/,
    );
  });
});
