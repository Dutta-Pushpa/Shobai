/**
 * Renders the SVG logo (app/icon.svg) to the PNG sizes browsers and app
 * installers expect. Run with `node scripts/generate-icons.mjs` after changing
 * the logo. Uses @napi-rs/canvas, which is already a dependency.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const root = process.cwd();
const svg = await readFile(path.join(root, "app", "icon.svg"));
const logo = await loadImage(svg);

async function render(size, file, { padding = 0, background } = {}) {
  const canvas = createCanvas(size, size);
  const context = canvas.getContext("2d");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, size, size);
  }
  const inner = size - padding * 2;
  context.drawImage(logo, padding, padding, inner, inner);
  await writeFile(file, canvas.toBuffer("image/png"));
  console.log(`wrote ${path.relative(root, file)}`);
}

await render(192, path.join(root, "public", "icons", "icon-192.png"));
await render(512, path.join(root, "public", "icons", "icon-512.png"));
// Maskable icons need the logo inside the central safe zone (80%).
await render(512, path.join(root, "public", "icons", "icon-maskable-512.png"), {
  padding: 52,
  background: "#2447a8",
});
await render(180, path.join(root, "app", "apple-icon.png"), { background: "#2447a8" });
