import { dataDragonCdnUrl } from "./data-dragon-url";
import type { GameAssetDescriptor, StaticDataLocale } from "./types";

export function itemIconDescriptor(input: {
  itemId: number;
  itemName: string;
  version: string;
  locale: StaticDataLocale;
}): GameAssetDescriptor {
  if (!Number.isSafeInteger(input.itemId) || input.itemId <= 0) {
    throw new Error("Item ID must be a positive integer.");
  }
  return {
    source: "riot_data_dragon",
    url: dataDragonCdnUrl(input.version, "item", `${input.itemId}.png`),
    width: 64,
    height: 64,
    version: input.version,
    locale: input.locale,
    rightsReview: "official_ddragon",
    alt: input.itemName,
  };
}
