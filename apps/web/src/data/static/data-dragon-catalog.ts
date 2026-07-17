import "server-only";

import {
  assertPinnedDataDragonVersion,
  dataDragonCatalogUrl,
  type StaticDataLocale,
} from "@summonstats/static-data";
import { cache } from "react";

import {
  parseDataDragonCatalog,
  type DataDragonCatalog,
} from "./data-dragon-catalog-core";

const DATA_DRAGON_TIMEOUT_MS = 8_000;

async function readCatalog(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DATA_DRAGON_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      cache: "force-cache",
      next: { revalidate: 86_400 },
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(
        `Data Dragon catalog request failed (${response.status}).`,
      );
    }
    return (await response.json()) as unknown;
  } finally {
    clearTimeout(timeout);
  }
}

const loadCatalog = cache(
  async (
    version: string,
    locale: StaticDataLocale,
  ): Promise<DataDragonCatalog | null> => {
    try {
      assertPinnedDataDragonVersion(version);
      const [champions, items, runes] = await Promise.all([
        readCatalog(dataDragonCatalogUrl(version, locale, "champion")),
        readCatalog(dataDragonCatalogUrl(version, locale, "item")),
        readCatalog(dataDragonCatalogUrl(version, locale, "runesReforged")),
      ]);
      return parseDataDragonCatalog({
        version,
        locale,
        champions,
        items,
        runes,
      });
    } catch {
      return null;
    }
  },
);

export function dataDragonLocale(locale: "en" | "tr"): StaticDataLocale {
  return locale === "tr" ? "tr_TR" : "en_US";
}

export function loadDataDragonCatalog(
  version: string,
  locale: "en" | "tr",
): Promise<DataDragonCatalog | null> {
  return loadCatalog(version, dataDragonLocale(locale));
}
