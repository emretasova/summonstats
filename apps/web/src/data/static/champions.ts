import {
  championIconDescriptor,
  championSplashDescriptor,
  type GameAssetDescriptor,
  type StaticDataLocale,
} from "@summonstats/static-data";

export const DEMO_DATA_DRAGON_VERSION = "16.14.1";

export type ChampionRole = "top" | "jungle" | "middle" | "bottom" | "support";

export type ChampionDirectoryEntry = {
  id: number;
  key: string;
  slug: string;
  names: Record<"en" | "tr", string>;
  roles: readonly ChampionRole[];
};

const entries = [
  {
    id: 103,
    key: "Ahri",
    slug: "ahri",
    names: { en: "Ahri", tr: "Ahri" },
    roles: ["middle"],
  },
  {
    id: 134,
    key: "Syndra",
    slug: "syndra",
    names: { en: "Syndra", tr: "Syndra" },
    roles: ["middle"],
  },
  {
    id: 39,
    key: "Irelia",
    slug: "irelia",
    names: { en: "Irelia", tr: "Irelia" },
    roles: ["top", "middle"],
  },
  {
    id: 111,
    key: "Nautilus",
    slug: "nautilus",
    names: { en: "Nautilus", tr: "Nautilus" },
    roles: ["support"],
  },
  {
    id: 203,
    key: "Kindred",
    slug: "kindred",
    names: { en: "Kindred", tr: "Kindred" },
    roles: ["jungle"],
  },
  {
    id: 61,
    key: "Orianna",
    slug: "orianna",
    names: { en: "Orianna", tr: "Orianna" },
    roles: ["middle"],
  },
  {
    id: 222,
    key: "Jinx",
    slug: "jinx",
    names: { en: "Jinx", tr: "Jinx" },
    roles: ["bottom"],
  },
  {
    id: 64,
    key: "LeeSin",
    slug: "lee-sin",
    names: { en: "Lee Sin", tr: "Lee Sin" },
    roles: ["jungle"],
  },
] as const satisfies readonly ChampionDirectoryEntry[];

export const championDirectory: readonly ChampionDirectoryEntry[] = entries;

export function resolveChampion(slug: string): ChampionDirectoryEntry | null {
  const normalized = slug.trim().toLowerCase();
  return championDirectory.find((entry) => entry.slug === normalized) ?? null;
}

function localeCode(locale: "en" | "tr"): StaticDataLocale {
  return locale === "tr" ? "tr_TR" : "en_US";
}

export function championIcon(
  champion: ChampionDirectoryEntry,
  locale: "en" | "tr",
  version = DEMO_DATA_DRAGON_VERSION,
): GameAssetDescriptor {
  return championIconDescriptor({
    championKey: champion.key,
    championName: champion.names[locale],
    version,
    locale: localeCode(locale),
  });
}

export function championSplash(
  champion: ChampionDirectoryEntry,
  locale: "en" | "tr",
  version = DEMO_DATA_DRAGON_VERSION,
): GameAssetDescriptor {
  return championSplashDescriptor({
    championKey: champion.key,
    championName: champion.names[locale],
    version,
    locale: localeCode(locale),
    decorative: true,
  });
}
