import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const ARTIFACT_DIRECTORY = path.join(process.cwd(), "tests", "artifacts");
const require = createRequire(import.meta.url);
const axePath = path.join(
  path.dirname(require.resolve("axe-core/package.json")),
  "axe.min.js",
);

const executableCandidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const executablePath = executableCandidates.find((candidate) =>
  existsSync(candidate),
);
if (!executablePath) {
  throw new Error(
    "No Chrome or Edge executable found. Set CHROME_PATH to run the UI smoke test.",
  );
}

const checks = [];
function check(name, condition, detail = "") {
  if (!condition) {
    throw new Error(`FAILED: ${name}${detail ? ` — ${detail}` : ""}`);
  }
  checks.push(name);
}

async function runAxe(page, label) {
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    }));
  });

  const blocking = violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  check(
    `axe ${label}: no serious or critical WCAG violations`,
    blocking.length === 0,
    JSON.stringify(blocking),
  );
  if (violations.length > 0) {
    console.warn(`axe ${label}: ${violations.length} lower-impact finding(s)`, violations);
  }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(BASE_URL);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Server did not become ready at ${BASE_URL}`);
}

async function main() {
  await waitForServer();
  await mkdir(ARTIFACT_DIRECTORY, { recursive: true });
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox"],
  });

  const consoleErrors = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  check("reader page loads", await page.getByRole("heading", { level: 1 }).isVisible());

  await page.keyboard.press("Tab");
  const firstFocus = await page.evaluate(() => ({
    className: document.activeElement?.className ?? "",
    text: document.activeElement?.textContent?.trim() ?? "",
  }));
  check("first Tab reaches the skip link", firstFocus.className.includes("skip-link"), firstFocus.text);
  await page.keyboard.press("Enter");
  const skipTarget = await page.evaluate(() => document.activeElement?.id);
  check("skip link moves focus to main", skipTarget === "main-content", String(skipTarget));

  await page.locator("#source-text").focus();
  await page.keyboard.insertText(
    "Introduction\n\nShobai keeps numbers like 42 and 3.14. It also keeps source references visible. The source remains separate from any adaptation.\n\nMethods\n\nWe tested pasted text.",
  );
  await page.locator('button[type="submit"]').focus();
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { name: "Introduction" }).waitFor();
  const resultFocus = await page.evaluate(() => document.activeElement?.id);
  check("successful extraction focuses the result heading", resultFocus === "result-title", String(resultFocus));
  check(
    "source text and references are shown",
    (await page
      .locator(".source-text")
      .filter({ hasText: "Shobai keeps numbers like 42 and 3.14." })
      .first()
      .isVisible()) &&
      (await page.getByText("Text block 2").isVisible()),
  );
  await runAxe(page, "reader result");

  check(
    "four content views are available",
    (await page.getByRole("tab", { name: "Source" }).isVisible()) &&
      (await page.getByRole("tab", { name: "Reading" }).isVisible()) &&
      (await page.getByRole("tab", { name: "Cards" }).isVisible()) &&
      (await page.getByRole("tab", { name: "Audio-first" }).isVisible()),
  );

  await page.getByRole("tab", { name: "Reading" }).click();
  await page.getByRole("heading", { name: "Key sentences (extracted)" }).first().waitFor();
  check(
    "reading view keeps source wording and labels extraction",
    (await page.getByText("Source-preserving reading view.").isVisible()) &&
      (await page.getByText("AI simplification is not configured").isVisible()),
  );
  await runAxe(page, "reading view");

  await page.getByRole("tab", { name: "Cards" }).click();
  await page.getByText("Source cards, not AI summaries.").waitFor();
  check(
    "cards view labels source-derived cards",
    (await page.getByText("AI-generated key points and image descriptions are not configured.").isVisible()) &&
      (await page.locator(".learning-card").count()) > 0,
  );
  await runAxe(page, "cards view");

  await page.getByRole("tab", { name: "Audio-first" }).click();
  await page.getByRole("heading", { name: "Transcript" }).waitFor();
  const audioState = await page.evaluate(() => ({
    supported: "speechSynthesis" in window,
    speaking: "speechSynthesis" in window ? window.speechSynthesis.speaking : false,
  }));
  check(
    "audio view shows a transcript and does not autoplay",
    (await page.getByText("No audio starts automatically.").isVisible()) &&
      audioState.speaking === false,
  );
  check(
    "audio controls are hidden when no voice is installed",
    !audioState.supported ||
      (await page.getByRole("button", { name: "Play" }).count()) > 0 ||
      (await page.getByText("speech voice is installed").isVisible()),
  );
  await runAxe(page, "audio view");

  await page.getByRole("tab", { name: "Source" }).focus();
  await page.keyboard.press("ArrowRight");
  check(
    "arrow keys move between content views",
    (await page.getByRole("tab", { name: "Reading" }).getAttribute("aria-selected")) === "true",
  );

  await page.getByRole("tab", { name: "Source" }).click();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const zoomLayout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  check(
    "200% text size does not create horizontal overflow",
    zoomLayout.scrollWidth <= zoomLayout.innerWidth + 1,
    `${zoomLayout.scrollWidth} > ${zoomLayout.innerWidth}`,
  );
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });

  await page.emulateMedia({ forcedColors: "active" });
  const forcedColors = await page.evaluate(() => ({
    matches: matchMedia("(forced-colors: active)").matches,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyColor: getComputedStyle(document.body).color,
  }));
  check(
    "forced-colors mode keeps content visible without horizontal overflow",
    forcedColors.matches &&
      forcedColors.scrollWidth <= forcedColors.innerWidth + 1 &&
      forcedColors.bodyColor !== "rgba(0, 0, 0, 0)",
    JSON.stringify(forcedColors),
  );
  await runAxe(page, "forced colors");
  await page.screenshot({
    path: path.join(ARTIFACT_DIRECTORY, "reader-forced-colors.png"),
    fullPage: true,
  });
  await page.emulateMedia({ forcedColors: "none" });

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedMotion = await page.evaluate(() => {
    const toSeconds = (value) =>
      value.endsWith("ms") ? parseFloat(value) / 1000 : parseFloat(value);
    const style = getComputedStyle(document.body);
    return {
      matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
      transitionSeconds: toSeconds(style.transitionDuration),
      animationSeconds: toSeconds(style.animationDuration),
    };
  });
  check(
    "reduced-motion preference shortens transitions and animations",
    reducedMotion.matches &&
      reducedMotion.transitionSeconds <= 0.001 &&
      reducedMotion.animationSeconds <= 0.001,
    JSON.stringify(reducedMotion),
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.screenshot({
    path: path.join(ARTIFACT_DIRECTORY, "reader-desktop.png"),
    fullPage: true,
  });

  await page.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  await page.locator('button[type="submit"]').focus();
  await page.keyboard.press("Enter");
  const alert = page.locator(".error-summary");
  await alert.waitFor();
  check(
    "empty submission shows and focuses an alert",
    (await alert.isVisible()) &&
      (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "alert",
  );

  await page.getByRole("radio", { name: "Upload a file" }).check();
  await page.locator("#source-file").setInputFiles(
    path.join(process.cwd(), "tests", "fixtures", "text.pdf"),
  );
  await page.locator('button[type="submit"]').focus();
  await page.keyboard.press("Enter");
  await page.getByText("Shobai extraction test page one.").waitFor();
  check(
    "PDF upload shows page references",
    (await page.getByText("Page 1").first().isVisible()) &&
      (await page.getByText("Page 2").first().isVisible()),
  );

  await page.goto(`${BASE_URL}/settings`, { waitUntil: "networkidle" });
  await page.getByRole("checkbox", { name: "Larger text" }).check();
  await page.getByRole("radio", { name: "English" }).check();
  const applied = await page.evaluate(() => ({
    textSize: document.documentElement.dataset.textSize,
    language: window.localStorage.getItem("shobai.preferences.v1"),
  }));
  check("presentation preference applies immediately", applied.textSize === "large", applied.textSize);
  check(
    "preferences are stored locally",
    applied.language?.includes('"largerText":true') && applied.language?.includes('"language":"en"'),
    applied.language ?? "empty",
  );

  await page.reload({ waitUntil: "networkidle" });
  check(
    "preferences persist after reload",
    (await page.getByRole("checkbox", { name: "Larger text" }).isChecked()) &&
      (await page.getByRole("radio", { name: "English" }).isChecked()),
  );
  check(
    "persisted text size applies after reload",
    (await page.evaluate(() => document.documentElement.dataset.textSize)) === "large",
  );
  await page.getByRole("checkbox", { name: "High contrast" }).check();
  check(
    "high contrast applies immediately",
    (await page.evaluate(() => document.documentElement.dataset.contrast)) === "high",
  );
  check(
    "unavailable preferences are disabled",
    await page.getByRole("checkbox", { name: "Image descriptions" }).isDisabled(),
  );
  await page.getByRole("button", { name: "Reset preferences" }).click();
  check(
    "reset returns preferences to defaults",
    (await page.evaluate(() => document.documentElement.dataset.contrast)) === "default" &&
      !(await page.getByRole("checkbox", { name: "Larger text" }).isChecked()),
  );
  await runAxe(page, "settings");

  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await runAxe(page, "home");

  const mobileContext = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();
  mobilePage.on("pageerror", (error) => consoleErrors.push(error.message));
  await mobilePage.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  const layout = await mobilePage.evaluate(() => {
    const controls = Array.from(
      document.querySelectorAll('button, select, input[type="text"], input[type="file"], textarea'),
    ).map((element) => element.getBoundingClientRect().height);
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      smallestControl: Math.min(...controls),
    };
  });
  check(
    "mobile layout does not overflow horizontally",
    layout.scrollWidth <= layout.innerWidth + 1,
    `${layout.scrollWidth} > ${layout.innerWidth}`,
  );
  check(
    "mobile primary controls meet the 44px touch target",
    layout.smallestControl >= 44,
    `${layout.smallestControl}px`,
  );
  await mobilePage.locator("#source-text").focus();
  await mobilePage.keyboard.insertText("Mobile paragraph with number 42.");
  await mobilePage.locator('button[type="submit"]').click();
  await mobilePage
    .locator(".source-text")
    .filter({ hasText: "Mobile paragraph with number 42." })
    .first()
    .waitFor();
  check("mobile extraction completes", await mobilePage.getByRole("heading", { name: "Section 1" }).isVisible());
  await mobilePage.screenshot({
    path: path.join(ARTIFACT_DIRECTORY, "reader-mobile.png"),
    fullPage: true,
  });

  check("no console errors or uncaught exceptions", consoleErrors.length === 0, consoleErrors.join(" | "));

  await mobileContext.close();
  await context.close();
  await browser.close();

  console.log(`UI smoke test passed (${checks.length} checks):`);
  for (const name of checks) console.log(`  ✓ ${name}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
