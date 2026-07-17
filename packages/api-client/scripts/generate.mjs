import { writeFile } from "node:fs/promises";

import { createClient } from "@hey-api/openapi-ts";

import {
  generatedPath,
  generatorPlugins,
  generatorVersion,
  manifestPath,
  sha256File,
  sha256GenerationConfig,
  sha256Generated,
  specPath,
} from "./generated-hash.mjs";

await createClient({
  input: specPath,
  output: generatedPath,
  plugins: generatorPlugins,
});

const manifest = {
  generator: generatorVersion,
  configSha256: sha256GenerationConfig(),
  specSha256: await sha256File(specPath),
  generatedSha256: await sha256Generated(),
};

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
