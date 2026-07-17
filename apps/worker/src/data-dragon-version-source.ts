import {
  assertPinnedDataDragonVersion,
  dataDragonVersionsUrl,
} from "@summonstats/static-data";

const MAX_VERSION_RESPONSE_BYTES = 64 * 1024;

export async function fetchOfficialDataDragonVersions(
  transport: typeof fetch = fetch,
): Promise<readonly string[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  let response: Response;
  try {
    response = await transport(dataDragonVersionsUrl(), {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    throw new Error("Data Dragon version catalog request failed.");
  }
  const body = await response.text();
  if (new TextEncoder().encode(body).byteLength > MAX_VERSION_RESPONSE_BYTES) {
    throw new Error("Data Dragon version catalog exceeded its size limit.");
  }
  const payload = JSON.parse(body) as unknown;
  if (!Array.isArray(payload) || payload.length === 0 || payload.length > 500) {
    throw new Error("Data Dragon version catalog is invalid.");
  }
  const versions: string[] = [];
  for (const value of payload) {
    if (typeof value !== "string") {
      throw new Error("Data Dragon version catalog is invalid.");
    }
    try {
      assertPinnedDataDragonVersion(value);
      versions.push(value);
    } catch {
      // Riot's official list also contains legacy lolpatch_* labels. They are
      // not valid pinned CDN versions for current catalog resolution.
    }
  }
  if (!versions.length) {
    throw new Error("Data Dragon catalog has no pinned semantic versions.");
  }
  return versions;
}
