import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";

export const packageRoot = resolve(import.meta.dirname, "..");
export const specPath = resolve(packageRoot, "openapi/summonstats.v1.json");
export const generatedPath = resolve(packageRoot, "src/generated");
export const manifestPath = resolve(generatedPath, "generation-manifest.json");
export const generatorVersion = "@hey-api/openapi-ts@0.99.0";
export const generatorPlugins = [
  "@hey-api/client-fetch",
  "@hey-api/typescript",
  "@hey-api/sdk",
];

export function sha256GenerationConfig() {
  return createHash("sha256")
    .update(JSON.stringify({ generatorVersion, generatorPlugins }))
    .digest("hex");
}

async function generatedFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await generatedFiles(path)));
    else if (path !== manifestPath) files.push(path);
  }

  return files;
}

export async function sha256File(path) {
  return createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
}

export async function sha256Generated() {
  const hash = createHash("sha256");
  const files = (await generatedFiles(generatedPath)).sort();

  for (const path of files) {
    hash.update(relative(generatedPath, path).split(sep).join("/"));
    hash.update("\0");
    hash.update(await readFile(path));
    hash.update("\0");
  }

  return hash.digest("hex");
}
