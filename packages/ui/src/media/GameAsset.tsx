"use client";

import type { GameAssetDescriptor } from "@summonstats/static-data";

export function GameAsset({
  asset,
  fallback,
  className = "",
}: {
  asset: GameAssetDescriptor | null;
  fallback: GameAssetDescriptor;
  className?: string;
}) {
  const selected = asset ?? fallback;
  return (
    <img
      className={`ss-game-asset ${className}`.trim()}
      src={selected.url}
      width={selected.width}
      height={selected.height}
      alt={selected.alt}
      decoding="async"
      loading="lazy"
      data-asset-source={selected.source}
      data-rights-review={selected.rightsReview}
      onError={(event) => {
        const image = event.currentTarget;
        if (image.dataset.fallbackApplied === "true") return;
        image.dataset.fallbackApplied = "true";
        image.dataset.assetSource = fallback.source;
        image.dataset.rightsReview = fallback.rightsReview;
        image.src = fallback.url;
        image.alt = fallback.alt;
      }}
    />
  );
}
