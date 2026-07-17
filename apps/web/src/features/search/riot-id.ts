export type ParsedRiotId = { gameName: string; tagLine: string };

export function parseRiotId(value: string): ParsedRiotId | null {
  const normalized = value.trim().normalize("NFC");
  const separator = normalized.lastIndexOf("#");
  if (separator < 3 || separator === normalized.length - 1) return null;
  const gameName = normalized.slice(0, separator).trim();
  const tagLine = normalized.slice(separator + 1).trim();
  if (gameName.length < 3 || gameName.length > 16) return null;
  if (tagLine.length < 3 || tagLine.length > 5) return null;
  if (/\p{C}/u.test(gameName) || /\p{C}|\s/u.test(tagLine)) return null;
  return { gameName, tagLine };
}
