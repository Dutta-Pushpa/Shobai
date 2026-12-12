/**
 * Renders the brand mark (assets/shobai-mark.png) to the PNG sizes browsers and
 * app installers expect. Run with `node scripts/generate-icons.mjs` after
 * changing the logo. Uses @napi-rs/canvas, which is already a dependency.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const root = process.cwd();
const mark = await readFile(path.join(root, "assets", "shobai-mark.png"));
const logo = await loadImage(mark);

async function render(size, file) {
  const canvas = createCanvas(size, size);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size, size);
  context.drawImage(logo, 0, 0, size, size);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, canvas.toBuffer("image/png"));
  console.log(`wrote ${path.relative(root, file)}`);
}

await render(192, path.join(root, "public", "icons", "icon-192.png"));
await render(512, path.join(root, "public", "icons", "icon-512.png"));
// The source mark already sits inside the maskable safe zone (80%).
await render(512, path.join(root, "public", "icons", "icon-maskable-512.png"));
await render(180, path.join(root, "app", "apple-icon.png"));
await render(64, path.join(root, "app", "icon.png"));
await render(128, path.join(root, "public", "brand", "shobai-mark-128.png"));
