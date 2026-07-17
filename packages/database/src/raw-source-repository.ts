import type { RiotEndpointKey } from "@summonstats/riot-api-client";
import {
  prepareRawRiotSource,
  riotEndpointRegistry,
  storeRawRiotSource,
  type RawRiotObjectStore,
} from "@summonstats/riot-api-client";

import type { SummonStatsDatabase } from "./client";
import { regionalClusters, sourceObjects } from "./schema";

export function createRawRiotCaptureRepository(
  db: SummonStatsDatabase,
  objectStore: RawRiotObjectStore,
) {
  return {
    async capture(input: {
      endpoint: RiotEndpointKey;
      route: string;
      sourceRef: string;
      payload: unknown;
      capturedAt: Date;
    }): Promise<{ sourceObjectRef: string }> {
      const definition = riotEndpointRegistry[input.endpoint];
      const prepared = prepareRawRiotSource({
        endpointFamily: definition.family,
        route: input.route,
        sourceRef: input.sourceRef,
        payload: input.payload,
        capturedAt: input.capturedAt,
      });
      await storeRawRiotSource(objectStore, prepared);
      const regionalCluster = regionalClusters.includes(
        input.route as (typeof regionalClusters)[number],
      )
        ? (input.route as (typeof regionalClusters)[number])
        : undefined;
      const [source] = await db
        .insert(sourceObjects)
        .values({
          endpointFamily: definition.family,
          route: input.route,
          regionalCluster,
          objectKey: prepared.objectKey,
          checksumSha256: prepared.checksumSha256,
          capturedAt: prepared.capturedAt,
          expiresAt: prepared.expiresAt,
          parserStatus: "captured",
        })
        .onConflictDoUpdate({
          target: sourceObjects.objectKey,
          set: {
            checksumSha256: prepared.checksumSha256,
            capturedAt: prepared.capturedAt,
            expiresAt: prepared.expiresAt,
          },
        })
        .returning({ id: sourceObjects.id });
      if (!source)
        throw new Error("Raw Riot source metadata was not persisted.");
      return { sourceObjectRef: source.id };
    },
  };
}
