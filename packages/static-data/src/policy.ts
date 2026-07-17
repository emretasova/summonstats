import type {
  GameAssetDescriptor,
  StaticAssetManifestEntry,
  UiDataMode,
} from "./types";

const PUBLIC_ALLOWED_RIGHTS = new Set(["official_ddragon", "reviewed"]);

export function isAssetAllowed(input: {
  rightsReview: StaticAssetManifestEntry["rightsReview"];
  dataMode: UiDataMode;
  isProduction: boolean;
}): boolean {
  if (input.rightsReview === "blocked") return false;
  if (input.dataMode === "public" && input.isProduction) {
    return PUBLIC_ALLOWED_RIGHTS.has(input.rightsReview);
  }
  return true;
}

export function assertAssetAllowed(
  asset: Pick<GameAssetDescriptor, "rightsReview" | "url">,
  dataMode: UiDataMode,
  isProduction: boolean,
): void {
  if (
    !isAssetAllowed({
      rightsReview: asset.rightsReview,
      dataMode,
      isProduction,
    })
  ) {
    throw new Error(`Asset is not approved for this surface: ${asset.url}`);
  }
}

export function assertManifestAllowed(
  entries: readonly StaticAssetManifestEntry[],
  dataMode: UiDataMode,
  isProduction: boolean,
): void {
  const rejected = entries.find(
    (entry) =>
      !isAssetAllowed({
        rightsReview: entry.rightsReview,
        dataMode,
        isProduction,
      }),
  );
  if (rejected) {
    throw new Error(
      `Asset ${rejected.assetKey} is not approved for public production.`,
    );
  }
}
