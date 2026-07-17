import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { buildApp } from "./app.js";

export const openApiArtifactPath = resolve(
  import.meta.dirname,
  "../../../packages/api-client/openapi/summonstats.v1.json",
);

export async function renderOpenApiArtifact(): Promise<string> {
  const app = buildApp();

  try {
    await app.ready();
    return `${JSON.stringify(app.swagger(), null, 2)}\n`;
  } finally {
    await app.close();
  }
}

export async function writeOpenApiArtifact(): Promise<void> {
  await writeFile(openApiArtifactPath, await renderOpenApiArtifact(), "utf8");
}

export async function checkOpenApiArtifact(): Promise<void> {
  const [expected, current] = await Promise.all([
    readFile(openApiArtifactPath, "utf8"),
    renderOpenApiArtifact(),
  ]);

  if (expected !== current) {
    throw new Error(
      "The committed OpenAPI artifact is stale. Run `pnpm api:generate` and commit the result.",
    );
  }
}
