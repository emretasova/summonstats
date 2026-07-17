import type { GameAssetDescriptor } from "./types";

export const gameAssetFallback: GameAssetDescriptor = {
  source: "summonstats_original",
  url: "/assets/game-asset-fallback.svg",
  width: 64,
  height: 64,
  rightsReview: "reviewed",
  alt: "",
};

export function withAssetFallback(
  asset: GameAssetDescriptor | null | undefined,
  alt: string,
): GameAssetDescriptor {
  return asset ?? { ...gameAssetFallback, alt };
}
