import type { DesignProfile, DesignProfileId } from "./types";

export const immersiveEsportsProfile: DesignProfile = {
  id: "immersive-esports-v1",
  status: "active",
  themeId: "immersive-esports-v1",
  componentRecipeSetId: "analytics-core-v1",
  layoutRecipeSetId: "immersive-layouts-v1",
  motionPresetSetId: "restrained-motion-v1",
  artDirectionId: "review-media-v1",
};

export type DesignRegistry = ReadonlyMap<DesignProfileId, DesignProfile>;

export function createDesignRegistry(
  profiles: readonly DesignProfile[],
): DesignRegistry {
  const registry = new Map<DesignProfileId, DesignProfile>();
  for (const profile of profiles) {
    if (registry.has(profile.id)) {
      throw new Error(`Duplicate design profile: ${profile.id}`);
    }
    registry.set(profile.id, Object.freeze({ ...profile }));
  }
  const active = [...registry.values()].filter(
    (profile) => profile.status === "active",
  );
  if (active.length !== 1) {
    throw new Error(
      "A design registry must contain exactly one active profile.",
    );
  }
  return registry;
}

export const designRegistry = createDesignRegistry([immersiveEsportsProfile]);

export function getDesignProfile(
  id: DesignProfileId,
  registry: DesignRegistry = designRegistry,
): DesignProfile {
  const profile = registry.get(id);
  if (!profile) throw new Error(`Unknown design profile: ${id}`);
  return profile;
}

export function getActiveDesignProfile(
  registry: DesignRegistry = designRegistry,
): DesignProfile {
  const active = [...registry.values()].find(
    (profile) => profile.status === "active",
  );
  if (!active) throw new Error("No active design profile is configured.");
  return active;
}

export function getProductionDesignProfile(
  id: DesignProfileId,
  registry: DesignRegistry = designRegistry,
): DesignProfile {
  const profile = getDesignProfile(id, registry);
  if (profile.status !== "active") {
    throw new Error(
      `Preview design profile cannot be used in production: ${id}`,
    );
  }
  return profile;
}
