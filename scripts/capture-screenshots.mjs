/**
 * Captures README screenshots from a running Shobai build.
 *
 *   npm run build && npx next start -p 3100
 *   BASE_URL=http://localhost:3100 node scripts/capture-screenshots.mjs
 *
 * Uses the bundled sample documents only (no private content) and reduced
 * motion, so nothing is caught mid-animation.
 */
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.join(process.cwd(), "docs", "screenshots");

const candidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const executablePath = candidates.find((candidate) => existsSync(candidate));
if (!executablePath) throw new Error("Set CHROME_PATH to a Chrome or Edge executable.");

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath, headless: true });

async function context(options) {
  const ctx = await browser.newContext({
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    ...options,
  });
  // Hide the first-run guide so the screenshots show the product itself.
  await ctx.addInitScript(() => {
    localStorage.setItem("shobai.reader-guide.v1", "dismissed");
  });
  return ctx;
}

// 1. Home page, desktop, light.
{
  const ctx = await context({ viewport: { width: 1280, height: 800 }, colorScheme: "light" });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(OUT, "home-desktop.png") });
  console.log("wrote docs/screenshots/home-desktop.png");
  await ctx.close();
}

// 2. Reader with a Bangla sample in the Cards view, desktop, dark.
{
  const ctx = await context({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Bangla sample/ }).click();
  await page.locator("form.reader-form button[type=submit]").click();
  await page.locator(".result-panel").waitFor();
  await page.getByRole("tab", { name: "Cards" }).click();
  await page.locator(".result-panel").scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const panel = document.querySelector(".result-panel");
    if (panel) window.scrollTo(0, panel.getBoundingClientRect().top + window.scrollY - 80);
  });
  await page.screenshot({ path: path.join(OUT, "reader-cards-dark.png") });
  console.log("wrote docs/screenshots/reader-cards-dark.png");
  await ctx.close();
}

// 3. Reader input on a phone.
{
  const ctx = await context({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "light",
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: "Audio" }).check();
  await page.locator(".reader-form").scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const form = document.querySelector(".reader-form");
    if (form) window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 70);
  });
  await page.screenshot({ path: path.join(OUT, "reader-audio-mobile.png") });
  console.log("wrote docs/screenshots/reader-audio-mobile.png");
  await ctx.close();
}

await browser.close();
