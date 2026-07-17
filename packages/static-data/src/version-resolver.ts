import { assertPinnedDataDragonVersion } from "./data-dragon-url";

const GAME_VERSION_PATTERN = /^(\d+)\.(\d+)(?:\.|$)/u;

export function resolveDataDragonVersion(
  gameVersion: string,
  officialVersions: readonly string[],
): string | null {
  const match = GAME_VERSION_PATTERN.exec(gameVersion);
  if (!match) return null;

  const patchPrefix = `${match[1]}.${match[2]}.`;
  const resolved = officialVersions.find((version) => {
    try {
      assertPinnedDataDragonVersion(version);
      return version.startsWith(patchPrefix);
    } catch {
      return false;
    }
  });

  return resolved ?? null;
}
