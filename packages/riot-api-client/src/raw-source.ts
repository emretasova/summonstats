import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";

export const RAW_RIOT_SOURCE_VERSION = "raw-riot-source-v1.0.0";
export const RAW_RIOT_RETENTION_DAYS = 30;

export interface RawRiotObjectStore {
  put(input: {
    key: string;
    body: Uint8Array;
    contentType: "application/json";
    contentEncoding: "gzip";
    expiresAt: Date;
  }): Promise<void>;
}

export interface PreparedRawRiotSource {
  objectKey: string;
  checksumSha256: string;
  capturedAt: Date;
  expiresAt: Date;
  compressedBody: Uint8Array;
  uncompressedBytes: number;
  compressedBytes: number;
}

export function prepareRawRiotSource(input: {
  endpointFamily: string;
  route: string;
  sourceRef: string;
  payload: unknown;
  capturedAt: Date;
}): PreparedRawRiotSource {
  if (
    !/^[a-z0-9-]{3,64}$/.test(input.endpointFamily) ||
    !/^[a-z0-9-]{2,32}$/i.test(input.route) ||
    input.sourceRef.length < 1 ||
    input.sourceRef.length > 256 ||
    !Number.isFinite(input.capturedAt.getTime())
  ) {
    throw new Error("Invalid raw Riot source metadata.");
  }
  const json = JSON.stringify(input.payload);
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > 16 * 1024 * 1024) {
    throw new Error("Raw Riot source exceeds the 16 MiB limit.");
  }
  const compressedBody = gzipSync(bytes, { level: 9 });
  const checksumSha256 = createHash("sha256").update(bytes).digest("hex");
  const sourceHash = createHash("sha256")
    .update(`${input.endpointFamily}\0${input.route}\0${input.sourceRef}`)
    .digest("hex");
  const expiresAt = new Date(
    input.capturedAt.getTime() + RAW_RIOT_RETENTION_DAYS * 86_400_000,
  );
  return {
    objectKey: `riot-raw/${input.capturedAt.toISOString().slice(0, 10)}/${sourceHash}.json.gz`,
    checksumSha256,
    capturedAt: input.capturedAt,
    expiresAt,
    compressedBody,
    uncompressedBytes: bytes.byteLength,
    compressedBytes: compressedBody.byteLength,
  };
}

export async function storeRawRiotSource(
  store: RawRiotObjectStore,
  prepared: PreparedRawRiotSource,
): Promise<void> {
  await store.put({
    key: prepared.objectKey,
    body: prepared.compressedBody,
    contentType: "application/json",
    contentEncoding: "gzip",
    expiresAt: prepared.expiresAt,
  });
}

export function decodeRawRiotSourceForTest(body: Uint8Array): unknown {
  return JSON.parse(gunzipSync(body).toString("utf8")) as unknown;
}
