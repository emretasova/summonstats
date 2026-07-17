import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const magic = Buffer.from("SSAE1", "ascii");
const headerLength = magic.length + 4 + 12 + 16;
const maximumArtifactBytes = 50_000_000;

export interface AccountExportKeyring {
  currentVersion: number;
  keys: ReadonlyMap<number, Buffer>;
}

export interface AccountExportArtifactMetadata {
  requestId: string;
  expiresAt: Date;
  contentSha256: string;
  byteLength: number;
  keyVersion: number;
}

function assertRequestId(requestId: string) {
  if (!/^prq_[A-Za-z0-9_-]{8,64}$/.test(requestId)) {
    throw new Error("Account export requires an opaque request ID.");
  }
}

function aad(requestId: string, expiresAt: Date, keyVersion: number) {
  return Buffer.from(
    `summonstats-account-export-v1:${requestId}:${expiresAt.toISOString()}:${keyVersion}`,
    "utf8",
  );
}

function keyFor(keyring: AccountExportKeyring, version: number) {
  const key = keyring.keys.get(version);
  if (!key || key.length !== 32) {
    throw new Error("Account export encryption key is unavailable.");
  }
  return key;
}

function contentHash(value: Buffer) {
  return createHash("sha256").update(value).digest("hex");
}

export function parseAccountExportKeyring(
  serialized: string | undefined,
  currentVersionValue: string | undefined,
): AccountExportKeyring {
  if (!serialized?.trim()) {
    throw new Error("ACCOUNT_EXPORT_KEYRING is required.");
  }
  const currentVersion = Number(currentVersionValue);
  if (!Number.isInteger(currentVersion) || currentVersion < 1) {
    throw new Error("ACCOUNT_EXPORT_CURRENT_KEY_VERSION must be positive.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("ACCOUNT_EXPORT_KEYRING must be valid JSON.");
  }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") {
    throw new Error("ACCOUNT_EXPORT_KEYRING must be a version-to-key object.");
  }

  const keys = new Map<number, Buffer>();
  for (const [rawVersion, rawKey] of Object.entries(parsed)) {
    const version = Number(rawVersion);
    if (
      !Number.isInteger(version) ||
      version < 1 ||
      typeof rawKey !== "string" ||
      !/^[A-Za-z0-9+/]{43}=$/.test(rawKey)
    ) {
      throw new Error("ACCOUNT_EXPORT_KEYRING contains an invalid entry.");
    }
    const key = Buffer.from(rawKey, "base64");
    if (key.length !== 32 || key.toString("base64") !== rawKey) {
      throw new Error("Account export keys must be canonical 32-byte base64.");
    }
    keys.set(version, key);
  }
  if (!keys.has(currentVersion)) {
    throw new Error("The current account export key version is unavailable.");
  }
  return { currentVersion, keys };
}

export function sealAccountExport(
  compressedPlaintext: Buffer,
  input: { requestId: string; expiresAt: Date; keyring: AccountExportKeyring },
): { body: Buffer; metadata: AccountExportArtifactMetadata } {
  assertRequestId(input.requestId);
  if (
    compressedPlaintext.length < 1 ||
    compressedPlaintext.length > maximumArtifactBytes - headerLength ||
    input.expiresAt.getTime() <= Date.now()
  ) {
    throw new Error("Account export plaintext or expiry is invalid.");
  }

  const keyVersion = input.keyring.currentVersion;
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    keyFor(input.keyring, keyVersion),
    iv,
  );
  cipher.setAAD(aad(input.requestId, input.expiresAt, keyVersion));
  const ciphertext = Buffer.concat([
    cipher.update(compressedPlaintext),
    cipher.final(),
  ]);
  const body = Buffer.allocUnsafe(headerLength + ciphertext.length);
  magic.copy(body, 0);
  body.writeUInt32BE(keyVersion, magic.length);
  iv.copy(body, magic.length + 4);
  cipher.getAuthTag().copy(body, magic.length + 4 + 12);
  ciphertext.copy(body, headerLength);

  return {
    body,
    metadata: {
      requestId: input.requestId,
      expiresAt: input.expiresAt,
      contentSha256: contentHash(compressedPlaintext),
      byteLength: body.length,
      keyVersion,
    },
  };
}

export function openAccountExport(
  body: Buffer,
  metadata: AccountExportArtifactMetadata,
  keyring: AccountExportKeyring,
  now = new Date(),
): Buffer {
  assertRequestId(metadata.requestId);
  if (
    body.length < headerLength + 1 ||
    body.length > maximumArtifactBytes ||
    body.length !== metadata.byteLength ||
    metadata.expiresAt.getTime() <= now.getTime() ||
    !/^[a-f0-9]{64}$/.test(metadata.contentSha256)
  ) {
    throw new Error("Account export artifact metadata is invalid or expired.");
  }
  if (!timingSafeEqual(body.subarray(0, magic.length), magic)) {
    throw new Error("Account export artifact format is invalid.");
  }
  const keyVersion = body.readUInt32BE(magic.length);
  if (keyVersion !== metadata.keyVersion) {
    throw new Error("Account export artifact key version is inconsistent.");
  }

  const iv = body.subarray(magic.length + 4, magic.length + 4 + 12);
  const tag = body.subarray(magic.length + 4 + 12, headerLength);
  const ciphertext = body.subarray(headerLength);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    keyFor(keyring, keyVersion),
    iv,
  );
  decipher.setAAD(aad(metadata.requestId, metadata.expiresAt, keyVersion));
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  const actualHash = Buffer.from(contentHash(plaintext), "hex");
  const expectedHash = Buffer.from(metadata.contentSha256, "hex");
  if (!timingSafeEqual(actualHash, expectedHash)) {
    throw new Error("Account export artifact integrity check failed.");
  }
  return plaintext;
}
