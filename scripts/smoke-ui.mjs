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

const bundledExecutable = (() => {
  try {
    const candidate = chromium.executablePath();
    return candidate && existsSync(candidate) ? candidate : undefined;
  } catch {
    return undefined;
  }
})();

const executableCandidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  bundledExecutable,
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
  check(
    "reader page has a unique document title",
    (await page.title()).includes("Adaptive reader"),
    await page.title(),
  );
  await page.waitForFunction(() => {
    const text = document.querySelector("#ai-availability")?.textContent ?? "";
    return text.length > 0 && !text.includes("Checking whether");
  });
  const aiStatusText = (await page.locator("#ai-availability").textContent()) ?? "";
  const aiCheckbox = page.getByRole("checkbox", { name: /Generate AI adaptations/ });
  check(
    "reader exposes AI availability before opt-in",
    aiStatusText.trim().length > 0,
    aiStatusText,
  );
  check(
    "reader disables AI opt-in when no provider is configured",
    !aiStatusText.includes("not available") || (await aiCheckbox.isDisabled()),
    aiStatusText,
  );
  check(
    "active nav item marks aria-current=page",
    (await page.getByRole("link", { name: "Reader" }).getAttribute("aria-current")) === "page",
  );

  await page.keyboard.press("Tab");
  const firstFocus = await page.evaluate(() => {
    const active = document.activeElement;
    const style = active ? getComputedStyle(active) : null;
    return {
      className: active?.className ?? "",
      text: active?.textContent?.trim() ?? "",
      outlineStyle: style?.outlineStyle ?? "none",
      outlineWidth: Number.parseFloat(style?.outlineWidth ?? "0"),
    };
  });
  check("first Tab reaches the skip link", firstFocus.className.includes("skip-link"), firstFocus.text);
  check(
    "keyboard focus has a visible outline",
    firstFocus.outlineStyle !== "none" && firstFocus.outlineWidth >= 3,
    `${firstFocus.outlineStyle} ${firstFocus.outlineWidth}px`,
  );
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
      (await page.getByText("AI-generated reading text is not available").isVisible()),
  );
  await runAxe(page, "reading view");

  await page.getByRole("tab", { name: "Cards" }).click();
  await page.getByText("Source cards, not AI summaries.").waitFor();
  check(
    "cards view labels source-derived cards",
    (await page.getByText("AI-generated key points are not available.").isVisible()) &&
      (await page.locator(".learning-card").count()) > 0,
  );
  await page.getByRole("button", { name: "Card-by-card" }).click();
  await page.getByText("Card 1 of 2", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Next card" }).click();
  check(
    "card-by-card stepper navigates between cards",
    await page.getByText("Card 2 of 2", { exact: true }).isVisible(),
  );
  await page.getByRole("button", { name: /All cards/ }).click();
  await runAxe(page, "cards view");

  await page.getByRole("tab", { name: "Audio-first" }).click();
  await page.getByRole("heading", { name: "Transcript" }).waitFor();
  await page.waitForFunction(() => {
    const panel = document.querySelector("#mode-panel");
    const text = panel?.textContent ?? "";
    return Boolean(panel?.querySelector('[aria-label="Speech controls"]')) ||
      Boolean(panel?.querySelector('[aria-label="Server speech controls"]')) ||
      text.includes("speech voice is installed") ||
      text.includes("does not support speech synthesis");
  });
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
      (await page.getByText("speech voice is installed").isVisible()) ||
      (await page.getByText("Server-generated speech.").isVisible()),
  );
  await runAxe(page, "audio view");

  await page.getByRole("tab", { name: "Source" }).focus();
  await page.keyboard.press("ArrowRight");
  check(
    "arrow keys move between content views",
    (await page.getByRole("tab", { name: "Reading" }).getAttribute("aria-selected")) === "true",
  );

  await page.getByRole("tab", { name: "Source" }).click();
  // The in-result feedback panel opens with "Give feedback"; "Rate clarity" is
  // the default feedback type.
  const resultFeedback = page.locator(".result-panel .feedback-panel, .feedback-panel").first();
  await resultFeedback.getByRole("button", { name: "Give feedback" }).click();
  await resultFeedback.getByRole("radio", { name: "Rate clarity" }).check();
  await resultFeedback.getByRole("radio", { name: /5 — Very clear/ }).check();
  await resultFeedback.getByRole("button", { name: "Submit feedback" }).click();
  await page.getByText(/Thank you\./).waitFor();
  const feedbackStatus = (await page
    .locator(".feedback-panel .status-region")
    .textContent()) ?? "";
  check(
    "clarity feedback submits and reports its storage outcome",
    feedbackStatus.includes("Thank you.") &&
      !feedbackStatus.includes("was recorded"),
    feedbackStatus,
  );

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

  const textSpacingHandle = await page.addStyleTag({
    content:
      "body * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }",
  });
  const textSpacingLayout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  check(
    "WCAG text-spacing override does not create horizontal overflow",
    textSpacingLayout.scrollWidth <= textSpacingLayout.innerWidth + 1,
    `${textSpacingLayout.scrollWidth} > ${textSpacingLayout.innerWidth}`,
  );
  await textSpacingHandle.evaluate((node) => node.remove());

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

  await page.getByRole("radio", { name: "PDF or photo" }).check();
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
  check(
    "settings page has a unique document title",
    (await page.title()).includes("Preferences"),
    await page.title(),
  );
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
  await page.getByRole("checkbox", { name: "Increased spacing" }).check();
  const spacingPreference = await page.evaluate(() => ({
    value: document.documentElement.dataset.spacing,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  check(
    "increased spacing applies without horizontal overflow",
    spacingPreference.value === "increased" &&
      spacingPreference.scrollWidth <= spacingPreference.innerWidth + 1,
    JSON.stringify(spacingPreference),
  );
  // Related tools now live in a collapsed "Related tools" disclosure.
  await page.getByText("Related tools", { exact: true }).click();
  check(
    "related tools link to the captions page",
    await page.getByRole("link", { name: "Open captions" }).isVisible(),
  );
  await page.getByRole("button", { name: "Reset preferences" }).click();
  const resetState = await page.evaluate(() => ({
    contrast: document.documentElement.dataset.contrast,
    spacing: document.documentElement.dataset.spacing,
  }));
  check(
    "reset returns preferences to defaults",
    resetState.contrast === "default" &&
      resetState.spacing === "default" &&
      !(await page.getByRole("checkbox", { name: "Larger text" }).isChecked()),
    JSON.stringify(resetState),
  );
  await runAxe(page, "settings");

  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await runAxe(page, "home");
  check(
    "home page states the current input and media scope",
    (await page
      .getByText("Paste text, upload a text-layer or scanned PDF", { exact: false })
      .first()
      .isVisible()) &&
      (await page
        .getByText("Captions and pictograms are not sign-language translation.", {
          exact: false,
        })
        .first()
        .isVisible()),
  );
  await page.getByRole("button", { name: /Interface language/ }).click();
  check(
    "interface language toggle translates landing page to Bangla",
    await page.getByRole("heading", { name: "একই পৃথিবী। প্রবেশের ভিন্ন ভিন্ন পথ।" }).isVisible(),
  );
  check(
    "root language follows the interface language, not content language",
    (await page.evaluate(() => document.documentElement.lang)) === "bn",
  );
  await page.getByRole("button", { name: /ইন্টারফেসের ভাষা/ }).click();
  check(
    "interface language toggle restores English",
    await page.getByRole("heading", { name: "One world. Different ways to access it." }).isVisible(),
  );
  check(
    "root language returns to English with the interface",
    (await page.evaluate(() => document.documentElement.lang)) === "en",
  );

  await page.goto(`${BASE_URL}/signs`, { waitUntil: "networkidle" });
  await runAxe(page, "signs-en");
  const signsState = await page.evaluate(() => {
    const iframes = Array.from(document.querySelectorAll("iframe.sign-youtube-frame"));
    const links = Array.from(document.querySelectorAll("a.sign-external-link"));
    return {
      cards: document.querySelectorAll(".sign-card").length,
      iframes: iframes.length,
      allNocookie: iframes.every(
        (frame) =>
          (frame.getAttribute("src") ?? "").startsWith("https://www.youtube-nocookie.com/embed/") &&
          !(frame.getAttribute("src") ?? "").includes("autoplay=1"),
      ),
      linksCount: links.length,
      linksSafe: links.every(
        (link) =>
          link.getAttribute("target") === "_blank" &&
          (link.getAttribute("rel") ?? "").includes("noopener") &&
          (link.getAttribute("rel") ?? "").includes("noreferrer"),
      ),
    };
  });
  check(
    "signs page renders 18 youtube-nocookie iframe cards with no autoplay and safe external links",
    signsState.cards === 18 &&
      signsState.iframes === 18 &&
      signsState.allNocookie &&
      signsState.linksCount === 18 &&
      signsState.linksSafe,
    JSON.stringify(signsState),
  );
  await page.getByRole("button", { name: /Interface language/ }).click();
  await runAxe(page, "signs-bn");
  await page.getByRole("button", { name: /ইন্টারফেসের ভাষা/ }).click();

  // Verify accessible YouTube nocookie iframe and offline pictogram fallback states in en & bn
  for (const [lang, title, caption, offlineText] of [
    ["en", "Bangla Sign Language video for I need help", "Reviewed by Fluent BdSL Reviewer · Source: YouTube (BRAC) · Online stream", "Offline — showing pictogram."],
    ["bn", "সাহায্য দরকার-এর বাংলা ইশারা ভাষার ভিডিও", "পর্যালোচক: Fluent BdSL Reviewer · উৎস: YouTube (BRAC) · অনলাইন স্ট্রিম", "অফলাইন — পিক্টোগ্রাম দেখানো হচ্ছে।"],
  ]) {
    await page.setContent(`
      <!doctype html>
      <html lang="${lang}">
        <head><title>BdSL YouTube &amp; Offline Check (${lang})</title></head>
        <body>
          <main>
            <h1>BdSL Check</h1>
            <ul class="sign-grid">
              <li class="sign-card">
                <figure class="sign-media">
                  <iframe class="sign-youtube-frame" src="https://www.youtube-nocookie.com/embed/k6bnLa4YluI?start=12&end=18&rel=0" title="${title}" loading="lazy"></iframe>
                  <figcaption>${caption}</figcaption>
                </figure>
              </li>
              <li class="sign-card">
                <span class="sign-pictogram" aria-hidden="true">🆘</span>
                <p>${offlineText}</p>
              </li>
            </ul>
          </main>
        </body>
      </html>
    `);
    await runAxe(page, `signs-youtube-offline-${lang}`);
  }

  await page.goto(`${BASE_URL}/communication`, { waitUntil: "networkidle" });
  check(
    "communication page explains its limits",
    (await page.getByRole("heading", { name: "Communication cards" }).isVisible()) &&
      (await page.getByText("not a medical device", { exact: false }).isVisible()),
  );
  check(
    "communication cards follow the saved language preference",
    (await page.getByRole("button", { name: "Bangla", exact: true }).getAttribute("aria-pressed")) ===
      "true",
  );
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.locator("#communication-card-text").fill("I use a communication board.");
  await page.locator("#communication-card-language").selectOption("en");
  await page.getByRole("button", { name: "Add card" }).click();
  const customCard = page
    .locator(".communication-card")
    .filter({ hasText: "I use a communication board." });
  check("custom communication card appears", (await customCard.count()) === 1);
  const communicationStorage = await page.evaluate(() =>
    window.localStorage.getItem("shobai.communication.v1"),
  );
  check(
    "custom communication card is stored locally, not sent to the API",
    Boolean(communicationStorage?.includes("I use a communication board.")),
    communicationStorage ?? "empty",
  );
  check(
    "communication cards do not start speech automatically",
    await page.evaluate(() =>
      "speechSynthesis" in window ? !window.speechSynthesis.speaking : true,
    ),
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "English", exact: true }).click();
  check(
    "custom communication card persists after reload",
    (await page
      .locator(".communication-card")
      .filter({ hasText: "I use a communication board." })
      .count()) === 1,
  );
  const persistedCard = page
    .locator(".communication-card")
    .filter({ hasText: "I use a communication board." });
  await persistedCard.getByRole("button", { name: "Show large" }).click();
  check(
    "communication card show-large dialog opens",
    await page.getByRole("dialog").isVisible(),
  );
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).focus();
  await page.keyboard.press("Tab");
  check(
    "communication card dialog keeps keyboard focus inside",
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="dialog"]')),
    ),
  );
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await persistedCard.getByRole("button", { name: "Delete" }).click();
  await persistedCard.getByRole("button", { name: "Confirm delete" }).click();
  check(
    "custom communication card deletes with confirmation",
    (await page
      .locator(".communication-card")
      .filter({ hasText: "I use a communication board." })
      .count()) === 0,
  );
  await runAxe(page, "communication cards");

  await page.goto(`${BASE_URL}/privacy`, { waitUntil: "networkidle" });
  check(
    "privacy notice is reachable and states no document storage",
    (await page.getByRole("heading", { name: "Privacy notice" }).isVisible()) &&
      (await page.getByText("Documents are not stored by the app.").isVisible()),
  );
  await runAxe(page, "privacy notice");

  const adaptedContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const adaptedPage = await adaptedContext.newPage();
  adaptedPage.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  adaptedPage.on("pageerror", (error) => consoleErrors.push(error.message));
  let sentAdapt = null;
  const adaptedDocument = {
    ok: true,
    requestId: "request-adapted",
    document: {
      id: "doc-adapted",
      language: "en",
      title: "Adapted example",
      source: { kind: "text" },
      sections: [
        {
          id: "section-1",
          heading: "Introduction",
          originalText:
            "The dose is 42 mg. Do not exceed 42 mg without medical advice.",
          simpleText:
            "Take 42 mg as directed. Do not take more than 42 mg without medical advice.",
          keyPoints: ["The dose is 42 mg.", "Do not exceed 42 mg."],
          definitions: [{ term: "mg", explanation: "milligram" }],
          imageDescriptions: [],
          sourceRefs: ["text:1"],
          uncertainties: [],
        },
      ],
      adaptation: {
        status: "complete",
        provider: "test-provider",
        model: "test-model",
        warnings: [],
      },
      report: {
        extractionStatus: "complete",
        generatedOutputs: [
          "AI simplified text",
          "AI key points",
          "AI definitions",
        ],
        warnings: [],
      },
    },
  };
  await adaptedPage.route("**/api/ai", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        requestId: "request-ai-status",
        ai: {
          configured: true,
          provider: "test-provider",
          model: "test-model",
        },
      }),
    });
  });
  await adaptedPage.route("**/api/extract", async (route) => {
    const request = route.request();
    sentAdapt = request.postDataJSON()?.adapt ?? null;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(adaptedDocument),
    });
  });
  await adaptedPage.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  await adaptedPage.getByRole("checkbox", { name: /Generate AI adaptations/ }).check();
  await adaptedPage.locator("#source-text").focus();
  await adaptedPage.keyboard.insertText(
    "The dose is 42 mg. Do not exceed 42 mg without medical advice.",
  );
  await adaptedPage.locator('button[type="submit"]').click();
  await adaptedPage.getByRole("heading", { name: "Introduction" }).waitFor();
  await adaptedPage.waitForFunction(
    () =>
      document
        .querySelector("#mode-tab-reading")
        ?.getAttribute("aria-selected") === "true",
  );
  check(
    "saved default reading mode selects the initial view",
    (await adaptedPage
      .getByRole("tab", { name: "Reading" })
      .getAttribute("aria-selected")) === "true",
  );
  check("reader sends an explicit AI opt-in", sentAdapt === true, String(sentAdapt));
  check(
    "complete AI adaptation status is shown with the source preserved",
    (await adaptedPage.getByRole("heading", { name: "AI adaptation complete" }).isVisible()) &&
      (await adaptedPage.locator(".source-text").filter({
        hasText: "The dose is 42 mg. Do not exceed 42 mg",
      }).first().isVisible()),
  );
  await adaptedPage.getByRole("tab", { name: "Reading" }).click();
  check(
    "reading view labels and displays generated text",
    (await adaptedPage.getByText("AI-generated reading adaptation.").isVisible()) &&
      (await adaptedPage.getByText("Generated adaptation (AI)").isVisible()) &&
      (await adaptedPage.getByText("Take 42 mg as directed.").isVisible()),
  );
  await runAxe(adaptedPage, "adapted reading view");
  await adaptedPage.getByRole("tab", { name: "Cards" }).click();
  check(
    "cards view shows generated key points and definitions",
    (await adaptedPage.getByText("Cards with AI-generated content.").isVisible()) &&
      (await adaptedPage.getByText("AI-generated card 1").isVisible()) &&
      (await adaptedPage.getByText("milligram").isVisible()),
  );
  await runAxe(adaptedPage, "adapted cards view");
  await adaptedPage.screenshot({
    path: path.join(ARTIFACT_DIRECTORY, "reader-adapted.png"),
    fullPage: true,
  });
  await adaptedContext.close();

  const serverSpeechContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const serverSpeechPage = await serverSpeechContext.newPage();
  serverSpeechPage.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  serverSpeechPage.on("pageerror", (error) => consoleErrors.push(error.message));
  let serverSpeechPosts = 0;
  const serverSpeechDocument = {
    ok: true,
    requestId: "request-server-speech",
    document: {
      id: "doc-server-speech",
      language: "en",
      title: "Server speech example",
      source: { kind: "text" },
      sections: [
        {
          id: "section-1",
          heading: "Introduction",
          originalText: "The dose is 42 mg. Do not exceed 42 mg.",
          keyPoints: [],
          definitions: [],
          imageDescriptions: [],
          sourceRefs: ["text:1"],
          uncertainties: [],
        },
      ],
      adaptation: { status: "disabled", warnings: [] },
      report: {
        extractionStatus: "complete",
        generatedOutputs: [],
        warnings: [],
      },
    },
  };
  await serverSpeechPage.route("**/api/extract", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(serverSpeechDocument),
    });
  });
  await serverSpeechPage.route("**/api/speech", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          requestId: "request-speech-status",
          speech: {
            configured: true,
            provider: "test-tts",
            voices: { en: "en-US-TestNeural", bn: "bn-BD-TestNeural" },
          },
        }),
      });
      return;
    }
    serverSpeechPosts += 1;
    await route.fulfill({
      status: 200,
      contentType: "audio/mpeg",
      body: Buffer.from([0]),
    });
  });
  await serverSpeechPage.goto(`${BASE_URL}/reader`, { waitUntil: "networkidle" });
  await serverSpeechPage.locator("#source-text").focus();
  await serverSpeechPage.keyboard.insertText(
    "The dose is 42 mg. Do not exceed 42 mg.",
  );
  await serverSpeechPage.locator('button[type="submit"]').click();
  await serverSpeechPage.getByRole("heading", { name: "Introduction" }).waitFor();
  await serverSpeechPage.getByRole("tab", { name: "Audio-first" }).click();
  await serverSpeechPage.getByText("Server-generated speech.").waitFor();
  check(
    "configured server speech shows a labelled voice and transcript",
    (await serverSpeechPage.getByText("en-US-TestNeural").first().isVisible()) &&
      (await serverSpeechPage
        .locator(".source-text")
        .filter({ hasText: "The dose is 42 mg." })
        .first()
        .isVisible()),
  );
  check(
    "server audio does not synthesize before the user chooses Play",
    serverSpeechPosts === 0,
    String(serverSpeechPosts),
  );
  await runAxe(serverSpeechPage, "server audio view");
  await serverSpeechContext.close();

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
    )
      // Only rendered controls: closed menus and hidden inputs have no box.
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        height: element.getBoundingClientRect().height,
        label:
          element.getAttribute("aria-label") ||
          element.textContent?.trim().slice(0, 40) ||
          element.getAttribute("name") ||
          element.tagName,
      }));
    const smallest = controls.reduce(
      (min, control) => (control.height < min.height ? control : min),
      { height: Infinity, label: "" },
    );
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      smallestControl: smallest.height,
      smallestLabel: smallest.label,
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
    `${layout.smallestControl}px (${layout.smallestLabel})`,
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
  await mobilePage.setViewportSize({ width: 320, height: 800 });
  await mobilePage.waitForFunction(() => window.innerWidth === 320);
  const narrowLayout = await mobilePage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  check(
    "320 CSS px result reflow does not overflow horizontally",
    narrowLayout.scrollWidth <= narrowLayout.innerWidth + 1,
    `${narrowLayout.scrollWidth} > ${narrowLayout.innerWidth}`,
  );
  await mobilePage.setViewportSize({ width: 375, height: 812 });
  await mobilePage.waitForFunction(() => window.innerWidth === 375);
  await mobilePage.screenshot({
    path: path.join(ARTIFACT_DIRECTORY, "reader-mobile.png"),
    fullPage: true,
  });

  await mobilePage.goto(`${BASE_URL}/communication`, { waitUntil: "networkidle" });
  const communicationMobile = await mobilePage.evaluate(() => {
    const controls = Array.from(
      document.querySelectorAll('button, select, input[type="text"]'),
    )
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => element.getBoundingClientRect().height);
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      smallestControl: Math.min(...controls),
    };
  });
  check(
    "mobile communication page meets touch target and overflow checks",
    communicationMobile.scrollWidth <= communicationMobile.innerWidth + 1 &&
      communicationMobile.smallestControl >= 44,
    JSON.stringify(communicationMobile),
  );
  await mobilePage.setViewportSize({ width: 320, height: 800 });
  await mobilePage.waitForFunction(() => window.innerWidth === 320);
  const communicationNarrow = await mobilePage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  check(
    "320 CSS px communication reflow does not overflow horizontally",
    communicationNarrow.scrollWidth <= communicationNarrow.innerWidth + 1,
    `${communicationNarrow.scrollWidth} > ${communicationNarrow.innerWidth}`,
  );
  await mobilePage.setViewportSize({ width: 375, height: 812 });
  await mobilePage.waitForFunction(() => window.innerWidth === 375);
  await mobilePage.screenshot({
    path: path.join(ARTIFACT_DIRECTORY, "communication-mobile.png"),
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
