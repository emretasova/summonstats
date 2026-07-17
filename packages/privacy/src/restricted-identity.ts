import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";

export const RESTRICTED_IDENTITY_VERSION = "restricted-identity-v1.0.0";

export type RestrictedIdentityDomain = "puuid" | "summoner_id" | "match_id";

export interface RestrictedIdentityKeyring {
  currentEncryptionVersion: number;
  encryptionKeys: ReadonlyMap<number, Uint8Array>;
  lookupKey: Uint8Array;
}

export interface ProtectedRestrictedIdentity {
  ciphertext: string;
  lookupHash: string;
  keyVersion: number;
}

export interface RestrictedIdentityProtector {
  protect(
    domain: RestrictedIdentityDomain,
    value: string,
  ): ProtectedRestrictedIdentity;
  lookup(domain: RestrictedIdentityDomain, value: string): string;
  decrypt(domain: RestrictedIdentityDomain, ciphertext: string): string;
}

function decodeBase64Key(value: string, name: string): Uint8Array {
  if (!/^[A-Za-z0-9+/]{43}=$/.test(value)) {
    throw new Error(`${name} must be a canonical base64-encoded 32-byte key.`);
  }
  const decoded = Buffer.from(value, "base64");
  if (decoded.byteLength !== 32 || decoded.toString("base64") !== value) {
    throw new Error(`${name} must be a canonical base64-encoded 32-byte key.`);
  }
  return decoded;
}

export function parseRestrictedIdentityKeyring(input: {
  currentEncryptionVersion: string | undefined;
  encryptionKey: string | undefined;
  lookupKey: string | undefined;
}): RestrictedIdentityKeyring {
  const version = Number(input.currentEncryptionVersion);
  if (!Number.isInteger(version) || version < 1 || version > 1_000_000) {
    throw new Error(
      "RIOT_IDENTITY_CURRENT_KEY_VERSION must be a positive integer.",
    );
  }
  if (!input.encryptionKey || !input.lookupKey) {
    throw new Error(
      "Restricted identity encryption and lookup keys are required.",
    );
  }
  return {
    currentEncryptionVersion: version,
    encryptionKeys: new Map([
      [
        version,
        decodeBase64Key(input.encryptionKey, "RIOT_IDENTITY_ENCRYPTION_KEY"),
      ],
    ]),
    lookupKey: decodeBase64Key(input.lookupKey, "RIOT_IDENTITY_LOOKUP_KEY"),
  };
}

function encryptionKey(
  keyring: RestrictedIdentityKeyring,
  version: number,
): Buffer {
  const key = keyring.encryptionKeys.get(version);
  if (!key || key.byteLength !== 32) {
    throw new Error("Restricted identity encryption key is unavailable.");
  }
  return Buffer.from(key);
}

function validateKeyring(keyring: RestrictedIdentityKeyring) {
  if (
    !Number.isInteger(keyring.currentEncryptionVersion) ||
    keyring.currentEncryptionVersion < 1 ||
    keyring.lookupKey.byteLength !== 32
  ) {
    throw new Error("Restricted identity keyring is invalid.");
  }
  encryptionKey(keyring, keyring.currentEncryptionVersion);
}

function validateValue(value: string) {
  if (value.length < 1 || value.length > 256 || /[\u0000-\u001f]/.test(value)) {
    throw new Error("Restricted identity value is invalid.");
  }
}

function aad(domain: RestrictedIdentityDomain, version: number): Buffer {
  return Buffer.from(
    `${RESTRICTED_IDENTITY_VERSION}:${domain}:${String(version)}`,
    "utf8",
  );
}

export function createRestrictedIdentityProtector(
  keyring: RestrictedIdentityKeyring,
  nonceSource: (size: number) => Uint8Array = randomBytes,
): RestrictedIdentityProtector {
  validateKeyring(keyring);

  function lookup(domain: RestrictedIdentityDomain, value: string): string {
    validateValue(value);
    return createHmac("sha256", Buffer.from(keyring.lookupKey))
      .update(`${RESTRICTED_IDENTITY_VERSION}\0${domain}\0${value}`)
      .digest("hex");
  }

  return {
    lookup,
    protect(domain, value) {
      validateValue(value);
      const keyVersion = keyring.currentEncryptionVersion;
      const nonce = Buffer.from(nonceSource(12));
      if (nonce.byteLength !== 12) {
        throw new Error(
          "Restricted identity nonce source must return 12 bytes.",
        );
      }
      const cipher = createCipheriv(
        "aes-256-gcm",
        encryptionKey(keyring, keyVersion),
        nonce,
      );
      cipher.setAAD(aad(domain, keyVersion));
      const encrypted = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final(),
      ]);
      const tag = cipher.getAuthTag();
      return {
        ciphertext: [
          "ssri1",
          String(keyVersion),
          nonce.toString("base64url"),
          tag.toString("base64url"),
          encrypted.toString("base64url"),
        ].join("."),
        lookupHash: lookup(domain, value),
        keyVersion,
      };
    },
    decrypt(domain, ciphertext) {
      const parts = ciphertext.split(".");
      if (parts.length !== 5 || parts[0] !== "ssri1") {
        throw new Error("Restricted identity envelope is invalid.");
      }
      const keyVersion = Number(parts[1]);
      if (!Number.isInteger(keyVersion) || keyVersion < 1) {
        throw new Error("Restricted identity envelope version is invalid.");
      }
      const nonce = Buffer.from(parts[2]!, "base64url");
      const tag = Buffer.from(parts[3]!, "base64url");
      const encrypted = Buffer.from(parts[4]!, "base64url");
      if (nonce.byteLength !== 12 || tag.byteLength !== 16) {
        throw new Error("Restricted identity envelope is malformed.");
      }
      try {
        const decipher = createDecipheriv(
          "aes-256-gcm",
          encryptionKey(keyring, keyVersion),
          nonce,
        );
        decipher.setAAD(aad(domain, keyVersion));
        decipher.setAuthTag(tag);
        return Buffer.concat([
          decipher.update(encrypted),
          decipher.final(),
        ]).toString("utf8");
      } catch {
        throw new Error("Restricted identity envelope authentication failed.");
      }
    },
  };
}
