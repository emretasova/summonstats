import { readFile } from "node:fs/promises";

import {
  generatorVersion,
  manifestPath,
  sha256File,
  sha256GenerationConfig,
  sha256Generated,
  specPath,
} from "./generated-hash.mjs";

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const [specSha256, generatedSha256] = await Promise.all([
  sha256File(specPath),
  sha256Generated(),
]);

if (
  manifest.generator !== generatorVersion ||
  manifest.configSha256 !== sha256GenerationConfig()
) {
  throw new Error("Generated API client uses an unexpected generator version.");
}

if (
  manifest.specSha256 !== specSha256 ||
  manifest.generatedSha256 !== generatedSha256
) {
  throw new Error(
    "Generated API client is stale or modified. Run `pnpm api:generate` and commit the result.",
  );
}
