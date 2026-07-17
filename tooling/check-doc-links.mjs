import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

function findMarkdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return findMarkdownFiles(path);
    return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
  });
}

const markdownFiles = [
  "README.md",
  "AGENTS.md",
  "PLANS.md",
  ...findMarkdownFiles("docs"),
];

const errors = [];
let checkedLinks = 0;

for (const file of markdownFiles) {
  const contents = readFileSync(file, "utf8");
  const links = contents.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/gu);

  for (const [, rawTarget] of links) {
    const target = rawTarget.trim().replace(/^<|>$/gu, "");
    if (/^(?:https?:|mailto:|#)/u.test(target)) continue;

    const pathOnly = decodeURIComponent(target.split("#", 1)[0]);
    if (!pathOnly) continue;

    checkedLinks += 1;
    const resolved = resolve(dirname(resolve(file)), pathOnly);
    if (!existsSync(resolved)) {
      errors.push(`${file}: broken local link ${target}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `Local documentation links are valid (${checkedLinks} links checked).`,
  );
}
