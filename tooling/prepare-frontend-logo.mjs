import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import sharp from "sharp";

const source = resolve("graphics/logo.png");
const output = resolve("apps/web/public/brand/summonstats-logo.review.png");

await mkdir(dirname(output), { recursive: true });
const result = await sharp(source)
  .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png({ compressionLevel: 9 })
  .toFile(output);

if (result.size > 250_000) {
  throw new Error("The review logo derivative exceeds its 250 KB budget.");
}

console.log(
  `Review-only logo derivative: ${result.width}x${result.height}, ${result.size} bytes.`,
);
