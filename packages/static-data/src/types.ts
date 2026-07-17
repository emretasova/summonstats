export type StaticAssetSource =
  "riot_data_dragon" | "reviewed_extra" | "summonstats_original";

export type AssetRightsReview =
  "official_ddragon" | "reviewed" | "review_only" | "blocked";

export type StaticDataLocale = "en_US" | "tr_TR";

export type GameAssetDescriptor = {
  source: StaticAssetSource;
  url: string;
  width: number;
  height: number;
  version?: string;
  locale?: StaticDataLocale;
  rightsReview: AssetRightsReview;
  alt: string;
};

export type StaticAssetCategory =
  | "champion_icon"
  | "champion_splash"
  | "item_icon"
  | "rune_icon"
  | "spell_icon"
  | "profile_icon"
  | "rank_icon"
  | "role_icon"
  | "objective_icon"
  | "brand_logo"
  | "atmosphere_video"
  | "atmosphere_poster";

export type StaticAssetManifestEntry = {
  assetKey: string;
  category: StaticAssetCategory;
  source: StaticAssetSource;
  sourceUrl: string;
  width: number;
  height: number;
  byteBudget?: number;
  checksum: string;
  rightsReview: AssetRightsReview;
  reviewedAt: string;
  dataDragonVersion?: string;
  locale?: StaticDataLocale;
};

export type UiDataMode = "demo" | "local_development" | "public" | "account";
