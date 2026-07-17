import type { StaticDataLocale } from "./types";

const DATA_DRAGON_ORIGIN = "https://ddragon.leagueoflegends.com";
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/u;
const SEGMENT_PATTERN = /^[A-Za-z0-9_.-]+$/u;

export function assertPinnedDataDragonVersion(version: string): void {
  if (!VERSION_PATTERN.test(version) || version.toLowerCase() === "latest") {
    throw new Error("A pinned Data Dragon version is required.");
  }
}

export function assertSafeAssetSegment(segment: string): void {
  if (!SEGMENT_PATTERN.test(segment) || segment === "." || segment === "..") {
    throw new Error("Unsafe Data Dragon asset segment.");
  }
}

export function dataDragonCdnUrl(
  version: string,
  category: "champion" | "item" | "spell" | "profileicon",
  fileName: string,
): string {
  assertPinnedDataDragonVersion(version);
  assertSafeAssetSegment(fileName);
  return `${DATA_DRAGON_ORIGIN}/cdn/${version}/img/${category}/${fileName}`;
}

export function dataDragonCatalogUrl(
  version: string,
  locale: StaticDataLocale,
  catalog: "champion" | "item" | "runesReforged",
): string {
  assertPinnedDataDragonVersion(version);
  const fileName = `${catalog}.json`;
  assertSafeAssetSegment(fileName);
  return `${DATA_DRAGON_ORIGIN}/cdn/${version}/data/${locale}/${fileName}`;
}

export function dataDragonVersionsUrl(): string {
  return `${DATA_DRAGON_ORIGIN}/api/versions.json`;
}

export function dataDragonSharedImageUrl(path: string): string {
  const segments = path.split("/");
  if (!segments.length || segments.some((segment) => !segment)) {
    throw new Error("A non-empty Data Dragon image path is required.");
  }
  segments.forEach(assertSafeAssetSegment);
  return `${DATA_DRAGON_ORIGIN}/cdn/img/${segments.join("/")}`;
}

export function championSplashUrl(championKey: string, skin = 0): string {
  assertSafeAssetSegment(championKey);
  if (!Number.isSafeInteger(skin) || skin < 0) {
    throw new Error("Champion skin index must be a non-negative integer.");
  }
  return `${DATA_DRAGON_ORIGIN}/cdn/img/champion/splash/${championKey}_${skin}.jpg`;
}

export function isOfficialDataDragonUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.origin === DATA_DRAGON_ORIGIN &&
      parsed.pathname.startsWith("/cdn/")
    );
  } catch {
    return false;
  }
}
