import { championSplashUrl, dataDragonCdnUrl } from "./data-dragon-url";
import type { GameAssetDescriptor, StaticDataLocale } from "./types";

export function championIconDescriptor(input: {
  championKey: string;
  championName: string;
  version: string;
  locale: StaticDataLocale;
}): GameAssetDescriptor {
  return {
    source: "riot_data_dragon",
    url: dataDragonCdnUrl(
      input.version,
      "champion",
      `${input.championKey}.png`,
    ),
    width: 120,
    height: 120,
    version: input.version,
    locale: input.locale,
    rightsReview: "official_ddragon",
    alt: input.championName,
  };
}

export function championSplashDescriptor(input: {
  championKey: string;
  championName: string;
  version: string;
  locale: StaticDataLocale;
  skin?: number;
  decorative?: boolean;
}): GameAssetDescriptor {
  return {
    source: "riot_data_dragon",
    url: championSplashUrl(input.championKey, input.skin),
    width: 1215,
    height: 717,
    version: input.version,
    locale: input.locale,
    rightsReview: "official_ddragon",
    alt: input.decorative ? "" : input.championName,
  };
}
