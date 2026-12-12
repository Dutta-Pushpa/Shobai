/**
 * scripts/record-demo.mjs
 *
 * Optional helper to capture the Shobai core demo journey as screenshots and a
 * short video artifact set for the backup demo. It walks a headless Chromium
 * session against a running `npm run start` (production) server.
 *
 * Prerequisites:
 *   - `npm run build && npm run start` (server on http://localhost:3000)
 *   - Playwright browsers installed (`npx playwright install chromium`)
 *
 * Usage:
 *   node scripts/record-demo.mjs
 *   BASE_URL=http://localhost:3001 node scripts/record-demo.mjs
 */

import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const OUT_DIR = process.env.DEMO_OUT_DIR || path.join(process.cwd(), "tests", "artifacts", "demo");
const SAMPLE_TEXT = "Shobai keeps the source visible. Take 42 mg as directed. Do not exceed 42 mg.";

const executableCandidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  (() => {
    try {
      const candidate = chromium.executablePath();
      return candidate && fs.existsSync(candidate) ? candidate : undefined;
    } catch {
      return undefined;
    }
  })(),
].filter(Boolean);

const executablePath = executableCandidates.find((candidate) => fs.existsSync(candidate));

async function waitForServer(url, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server may still be starting.
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  if (!executablePath) {
    throw new Error("No Chrome or Edge executable found. Set CHROME_PATH to run the demo script.");
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  await waitForServer(BASE_URL);

  const browser = await chromium.launch({ headless: true, executablePath });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    recordVideo: { dir: OUT_DIR, size: { width: 1280, height: 900 } },
  });
  const page = await context.newPage();

  const capture = (name) =>
    page.screenshot({ path: path.join(OUT_DIR, `${name}.png`), fullPage: true });
  const video = page.video();

  try {
    // 1. Home / reader
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
    await capture("01-home");

    const readerLink = page.locator('a[href*="/reader"], [role="link"][href*="/reader"], text=/reader/i').first();
    if ((await readerLink.count()) > 0) {
      await readerLink.click();
      await page.waitForURL((url) => url.pathname === "/reader", { timeout: 10000 });
    }
    await capture("02-reader-form");

    // 2. Paste text and submit
    const textarea = page.locator("textarea, [role='textbox']").first();
    if ((await textarea.count()) > 0) {
      await textarea.fill(SAMPLE_TEXT);
      await capture("03-text-pasted");
    }

    const submit = page.locator("button[type='submit'], [role='button']:has-text('Process'), [role='button']:has-text('Extract'), button:has-text('Submit')").first();
    if ((await submit.count()) > 0) {
      await submit.click();
      await page.waitForResponse((res) => res.url().includes("/api/extract") && res.status() === 200, { timeout: 30000 });
      await capture("04-extracted-result");
    }

    // 3. Switch views
    const tabs = page.locator('[role="tab"], [role="button"]:has-text("Source"), [role="button"]:has-text("Reading"), [role="button"]:has-text("Cards"), [role="button"]:has-text("Audio-first")');
    const tabCount = await tabs.count();
    for (let i = 0; i < tabCount; i++) {
      const label = await tabs.nth(i).innerText().catch(() => `tab-${i}`);
      await tabs.nth(i).click();
      await page.waitForTimeout(500);
      await capture(`05-view-${String(i).padStart(2, "0")}-${label.replace(/\s+/g, "-").toLowerCase()}`);
    }

    // 4. Quality report area
    const report = page.locator('[role="region"]:has-text("report"), [aria-label*="report" i], :text("Quality report"), :text("uncertainty")').first();
    if ((await report.count()) > 0) {
      await capture("06-quality-report");
    }

    // 5. Communication cards: add custom card + reload persistence
    const commLink = page.locator('a[href*="/communication"], [role="link"][href*="/communication"], text=/communication/i').first();
    if ((await commLink.count()) > 0) {
      await commLink.click();
      await page.waitForURL((url) => url.pathname === "/communication", { timeout: 10000 });
      await capture("07-communication-board");

      const addInput = page.locator('input[placeholder*="card" i], input[aria-label*="card" i], textarea[placeholder*="card" i]').first();
      if ((await addInput.count()) > 0) {
        await addInput.fill("Demo custom card phrase.");
        const addBtn = page.locator('button:has-text("Add"), [role="button"]:has-text("Add")').first();
        if ((await addBtn.count()) > 0) {
          await addBtn.click();
          await page.waitForTimeout(500);
          await capture("08-card-added");
        }
      }

      await page.reload();
      await page.waitForURL((url) => url.pathname === "/communication", { timeout: 10000 });
      await capture("09-card-persisted-after-reload");
    }

    // 6. Privacy and settings
    const privacyLink = page.locator('a[href*="/privacy"], [role="link"][href*="/privacy"], text=/privacy/i').first();
    if ((await privacyLink.count()) > 0) {
      await privacyLink.click();
      await page.waitForURL((url) => url.pathname === "/privacy", { timeout: 10000 });
      await capture("10-privacy");
    }

    const settingsLink = page.locator('a[href*="/settings"], [role="link"][href*="/settings"], text=/settings/i').first();
    if ((await settingsLink.count()) > 0) {
      await settingsLink.click();
      await page.waitForURL((url) => url.pathname === "/settings", { timeout: 10000 });
      await capture("11-settings");
    }

    await capture("12-final");

    console.log(`Demo artifacts written to ${OUT_DIR}`);
  } catch (err) {
    console.error("Demo recording failed:", err);
    try { await capture("error-state"); } catch {}
    process.exitCode = 1;
  } finally {
    await context.close();
    if (video) {
      await video.saveAs(path.join(OUT_DIR, "demo-journey.webm")).catch(() => {});
    }
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
