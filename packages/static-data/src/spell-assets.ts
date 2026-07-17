import { dataDragonCdnUrl } from "./data-dragon-url";
import type { GameAssetDescriptor, StaticDataLocale } from "./types";

export function spellIconDescriptor(input: {
  spellKey: string;
  spellName: string;
  version: string;
  locale: StaticDataLocale;
}): GameAssetDescriptor {
  return {
    source: "riot_data_dragon",
    url: dataDragonCdnUrl(input.version, "spell", `${input.spellKey}.png`),
    width: 64,
    height: 64,
    version: input.version,
    locale: input.locale,
    rightsReview: "official_ddragon",
    alt: input.spellName,
  };
}

export function profileIconDescriptor(input: {
  profileIconId: number;
  version: string;
  locale: StaticDataLocale;
  alt: string;
}): GameAssetDescriptor {
  if (!Number.isSafeInteger(input.profileIconId) || input.profileIconId < 0) {
    throw new Error("Profile icon ID must be a non-negative integer.");
  }
  return {
    source: "riot_data_dragon",
    url: dataDragonCdnUrl(
      input.version,
      "profileicon",
      `${input.profileIconId}.png`,
    ),
    width: 128,
    height: 128,
    version: input.version,
    locale: input.locale,
    rightsReview: "official_ddragon",
    alt: input.alt,
  };
}
