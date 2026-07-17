import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return markdownFiles(path);
      return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
    }),
  );
  return files.flat();
}

for (const file of await markdownFiles("docs/frontend")) {
  const current = await readFile(file, "utf8");
  const normalized = current
    .replace(/\r\n/gu, "\n")
    .replace(/[ \t]+$/gmu, "")
    .replace(/\n*$/u, "\n");
  if (normalized !== current) await writeFile(file, normalized, "utf8");
}
