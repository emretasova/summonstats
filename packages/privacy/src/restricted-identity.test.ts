import { describe, expect, it } from "vitest";

import {
  createRestrictedIdentityProtector,
  parseRestrictedIdentityKeyring,
  type RestrictedIdentityKeyring,
} from "./restricted-identity.js";

function keyring(currentEncryptionVersion = 2): RestrictedIdentityKeyring {
  return {
    currentEncryptionVersion,
    encryptionKeys: new Map([
      [1, Buffer.alloc(32, 1)],
      [2, Buffer.alloc(32, 2)],
    ]),
    lookupKey: Buffer.alloc(32, 9),
  };
}

describe("restricted identity protector", () => {
  it("parses only canonical independent 32-byte server keys", () => {
    const parsed = parseRestrictedIdentityKeyring({
      currentEncryptionVersion: "2",
      encryptionKey: Buffer.alloc(32, 1).toString("base64"),
      lookupKey: Buffer.alloc(32, 2).toString("base64"),
    });
    expect(parsed.currentEncryptionVersion).toBe(2);
    expect(parsed.encryptionKeys.get(2)).toHaveLength(32);
    expect(parsed.lookupKey).toHaveLength(32);
    expect(() =>
      parseRestrictedIdentityKeyring({
        currentEncryptionVersion: "0",
        encryptionKey: "not-a-key",
        lookupKey: "not-a-key",
      }),
    ).toThrow(/positive integer/);
  });

  it("encrypts with authenticated domain separation and stable HMAC lookup", () => {
    let nonce = 0;
    const protector = createRestrictedIdentityProtector(keyring(), (size) =>
      Buffer.alloc(size, ++nonce),
    );
    const first = protector.protect("puuid", "restricted-value");
    const second = protector.protect("puuid", "restricted-value");
    expect(first.ciphertext).not.toBe(second.ciphertext);
    expect(first.lookupHash).toBe(second.lookupHash);
    expect(first.lookupHash).toMatch(/^[a-f0-9]{64}$/);
    expect(protector.decrypt("puuid", first.ciphertext)).toBe(
      "restricted-value",
    );
    expect(() => protector.decrypt("match_id", first.ciphertext)).toThrow(
      /authentication/,
    );
    expect(protector.lookup("match_id", "restricted-value")).not.toBe(
      first.lookupHash,
    );
  });

  it("decrypts old encryption versions while new writes use the active key", () => {
    const oldProtector = createRestrictedIdentityProtector(keyring(1), (size) =>
      Buffer.alloc(size, 1),
    );
    const oldEnvelope = oldProtector.protect("summoner_id", "old-value");
    const rotated = createRestrictedIdentityProtector(keyring(2), (size) =>
      Buffer.alloc(size, 2),
    );
    expect(oldEnvelope.keyVersion).toBe(1);
    expect(rotated.decrypt("summoner_id", oldEnvelope.ciphertext)).toBe(
      "old-value",
    );
    expect(rotated.protect("summoner_id", "new-value").keyVersion).toBe(2);
  });

  it("rejects invalid keys, nonce sizes, and tampered envelopes", () => {
    expect(() =>
      createRestrictedIdentityProtector({
        currentEncryptionVersion: 1,
        encryptionKeys: new Map([[1, Buffer.alloc(31)]]),
        lookupKey: Buffer.alloc(32),
      }),
    ).toThrow(/key/);
    const protector = createRestrictedIdentityProtector(keyring(), () =>
      Buffer.alloc(11),
    );
    expect(() => protector.protect("puuid", "value")).toThrow(/12 bytes/);

    const valid = createRestrictedIdentityProtector(keyring(), (size) =>
      Buffer.alloc(size, 3),
    ).protect("puuid", "value");
    const tampered = `${valid.ciphertext.slice(0, -1)}A`;
    expect(() =>
      createRestrictedIdentityProtector(keyring()).decrypt("puuid", tampered),
    ).toThrow(/authentication/);
  });
});
