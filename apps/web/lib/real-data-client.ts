import "server-only";

import { createClient } from "@summonstats/api-client";

import { resolveRealDataApiBaseUrl } from "./real-data-config";

export function createSummonStatsServerClient(
  environment: Readonly<Record<string, string | undefined>> = process.env,
) {
  return createClient({
    baseUrl: resolveRealDataApiBaseUrl(environment.SUMMONSTATS_API_BASE_URL),
  });
}
