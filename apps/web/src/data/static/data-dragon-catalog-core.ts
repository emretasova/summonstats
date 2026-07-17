import type { StaticDataLocale } from "@summonstats/static-data";

export type DataDragonChampion = {
  id: number;
  key: string;
  slug: string;
  name: string;
};

export type DataDragonItem = {
  id: number;
  name: string;
};

export type DataDragonRune = {
  id: number;
  name: string;
  imagePath: string;
};

export type DataDragonCatalog = {
  version: string;
  locale: StaticDataLocale;
  champions: ReadonlyMap<number, DataDragonChampion>;
  items: ReadonlyMap<number, DataDragonItem>;
  runes: ReadonlyMap<number, DataDragonRune>;
};

const CHAMPION_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function findDataDragonChampionBySlug(
  catalog: DataDragonCatalog,
  slug: string,
): DataDragonChampion | null {
  const normalized = slug.trim().toLowerCase();
  if (!CHAMPION_SLUG_PATTERN.test(normalized)) return null;
  return (
    Array.from(catalog.champions.values()).find(
      (champion) => champion.slug === normalized,
    ) ?? null
  );
}

const statRuneShards = [
  [
    5001,
    { en_US: "Health scaling", tr_TR: "Can artışı" },
    "StatModsHealthScalingIcon.png",
  ],
  [5002, { en_US: "Armor", tr_TR: "Zırh" }, "StatModsArmorIcon.png"],
  [
    5003,
    { en_US: "Magic resistance", tr_TR: "Büyü direnci" },
    "StatModsMagicResIcon.png",
  ],
  [
    5005,
    { en_US: "Attack speed", tr_TR: "Saldırı hızı" },
    "StatModsAttackSpeedIcon.png",
  ],
  [
    5007,
    { en_US: "Ability haste", tr_TR: "Yetenek hızı" },
    "StatModsCDRScalingIcon.png",
  ],
  [
    5008,
    { en_US: "Adaptive force", tr_TR: "Değişken kuvvet" },
    "StatModsAdaptiveForceIcon.png",
  ],
  [
    5010,
    { en_US: "Movement speed", tr_TR: "Hareket hızı" },
    "StatModsMovementSpeedIcon.png",
  ],
  [5011, { en_US: "Health", tr_TR: "Can" }, "StatModsHealthPlusIcon.png"],
  [
    5013,
    { en_US: "Tenacity and health", tr_TR: "Sıvışma ve can" },
    "StatModsTenacityIcon.png",
  ],
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function championSlug(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/gu, "$1-$2")
    .replace(/[^A-Za-z0-9-]/gu, "")
    .toLowerCase();
}

function parseChampions(payload: unknown): Map<number, DataDragonChampion> {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new Error("Data Dragon champion catalog is invalid.");
  }
  const champions = new Map<number, DataDragonChampion>();
  for (const value of Object.values(payload.data)) {
    if (
      !isRecord(value) ||
      typeof value.id !== "string" ||
      typeof value.key !== "string" ||
      typeof value.name !== "string"
    ) {
      throw new Error("Data Dragon champion entry is invalid.");
    }
    const id = Number(value.key);
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error("Data Dragon champion ID is invalid.");
    }
    champions.set(id, {
      id,
      key: value.id,
      slug: championSlug(value.id),
      name: value.name,
    });
  }
  if (!champions.size)
    throw new Error("Data Dragon champion catalog is empty.");
  return champions;
}

function parseItems(payload: unknown): Map<number, DataDragonItem> {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new Error("Data Dragon item catalog is invalid.");
  }
  const items = new Map<number, DataDragonItem>();
  for (const [rawId, value] of Object.entries(payload.data)) {
    if (!isRecord(value) || typeof value.name !== "string") continue;
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id <= 0) continue;
    items.set(id, { id, name: value.name });
  }
  if (!items.size) throw new Error("Data Dragon item catalog is empty.");
  return items;
}

function parseRunes(
  payload: unknown,
  locale: StaticDataLocale,
): Map<number, DataDragonRune> {
  if (!Array.isArray(payload)) {
    throw new Error("Data Dragon rune catalog is invalid.");
  }
  const runes = new Map<number, DataDragonRune>();
  for (const style of payload) {
    if (!isRecord(style) || !Array.isArray(style.slots)) continue;
    for (const slot of style.slots) {
      if (!isRecord(slot) || !Array.isArray(slot.runes)) continue;
      for (const rune of slot.runes) {
        if (
          !isRecord(rune) ||
          typeof rune.id !== "number" ||
          typeof rune.name !== "string" ||
          typeof rune.icon !== "string" ||
          !Number.isSafeInteger(rune.id) ||
          rune.id <= 0
        ) {
          continue;
        }
        runes.set(rune.id, {
          id: rune.id,
          name: rune.name,
          imagePath: rune.icon,
        });
      }
    }
  }
  for (const [id, names, fileName] of statRuneShards) {
    runes.set(id, {
      id,
      name: names[locale],
      imagePath: `perk-images/StatMods/${fileName}`,
    });
  }
  if (!runes.size) throw new Error("Data Dragon rune catalog is empty.");
  return runes;
}

export function parseDataDragonCatalog(input: {
  version: string;
  locale: StaticDataLocale;
  champions: unknown;
  items: unknown;
  runes: unknown;
}): DataDragonCatalog {
  return {
    version: input.version,
    locale: input.locale,
    champions: parseChampions(input.champions),
    items: parseItems(input.items),
    runes: parseRunes(input.runes, input.locale),
  };
}
