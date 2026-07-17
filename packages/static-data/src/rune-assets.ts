import { dataDragonSharedImageUrl } from "./data-dragon-url";
import type { GameAssetDescriptor, StaticDataLocale } from "./types";

export function runeIconDescriptor(input: {
  imagePath: string;
  runeName: string;
  version: string;
  locale: StaticDataLocale;
}): GameAssetDescriptor {
  return {
    source: "riot_data_dragon",
    url: dataDragonSharedImageUrl(input.imagePath),
    width: 64,
    height: 64,
    version: input.version,
    locale: input.locale,
    rightsReview: "official_ddragon",
    alt: input.runeName,
  };
}
