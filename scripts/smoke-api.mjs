import { readFile } from "node:fs/promises";
import path from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const ENDPOINT = `${BASE_URL}/api/extract`;
const SPEECH_ENDPOINT = `${BASE_URL}/api/speech`;
const HEALTH_ENDPOINT = `${BASE_URL}/api/health`;
const AI_ENDPOINT = `${BASE_URL}/api/ai`;
const fixtures = path.join(process.cwd(), "tests", "fixtures");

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

async function fileBytes(name) {
  return new Uint8Array(await readFile(path.join(fixtures, name)));
}

async function postJson(body) {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { response, payload: await response.json() };
}

async function postFile(name, type, language = "en", filename = name) {
  const form = new FormData();
  form.set("file", new File([await fileBytes(name)], filename, { type }));
  form.set("language", language);
  const response = await fetch(ENDPOINT, { method: "POST", body: form });
  return { response, payload: await response.json() };
}

const results = [];
function check(name, condition, detail = "") {
  if (!condition) throw new Error(`FAILED: ${name}${detail ? ` — ${detail}` : ""}`);
  results.push(name);
}

async function main() {
  await waitForServer();

  const home = await fetch(BASE_URL);
  const csp = home.headers.get("content-security-policy") ?? "";
  check("home returns 200", home.status === 200);
  check(
    "security headers deny framing and limit content",
    home.headers.get("x-frame-options") === "DENY" &&
      home.headers.get("x-content-type-options") === "nosniff" &&
      csp.includes("default-src 'self'") &&
      csp.includes("object-src 'none'") &&
      csp.includes("frame-ancestors 'none'"),
  );
  const permissionsPolicy = home.headers.get("permissions-policy") ?? "";
  check(
    "permissions policy disables unused device access",
    ["camera=()", "geolocation=()", "payment=()"].every((rule) =>
      permissionsPolicy.includes(rule),
    ),
    permissionsPolicy,
  );
  check(
    "microphone is limited to this origin (in-browser recording)",
    permissionsPolicy.includes("microphone=(self)"),
    permissionsPolicy,
  );
  check(
    "HSTS is absent unless explicitly enabled",
    !home.headers.has("strict-transport-security") ||
      process.env.ENABLE_HSTS === "on",
  );

  const ping = await fetch(`${BASE_URL}/api/ping`);
  const pingPayload = await ping.json();
  check(
    "ping returns a cheap, uncached liveness payload",
    ping.status === 200 &&
      pingPayload.ok === true &&
      ping.headers.get("cache-control") === "no-store",
  );
  const pingHead = await fetch(`${BASE_URL}/api/ping`, { method: "HEAD" });
  check("ping answers HEAD requests", pingHead.status === 200);

  const health = await fetch(HEALTH_ENDPOINT);
  const healthPayload = await health.json();
  check(
    "health endpoint returns a bounded payload",
    health.status === 200 &&
      healthPayload.ok === true &&
      healthPayload.service === "shobai" &&
      !JSON.stringify(healthPayload).includes("key"),
  );
  check(
    "health reports optional AI and speech capability without secrets",
    typeof healthPayload.capabilities?.ai?.configured === "boolean" &&
      typeof healthPayload.capabilities?.speech?.configured === "boolean",
  );
  check(
    "health response is not cached",
    health.headers.get("cache-control") === "no-store",
  );

  const aiStatusResponse = await fetch(AI_ENDPOINT);
  const aiStatusPayload = await aiStatusResponse.json();
  check(
    "AI status reports configuration before opt-in",
    aiStatusResponse.status === 200 &&
      typeof aiStatusPayload.ai?.configured === "boolean" &&
      !JSON.stringify(aiStatusPayload).includes("key"),
  );

  const crossOrigin = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://evil.example",
    },
    body: JSON.stringify({
      kind: "text",
      text: "This must not be processed.",
      language: "en",
    }),
  });
  const crossOriginPayload = await crossOrigin.json();
  check(
    "cross-origin extraction returns 403 FORBIDDEN_ORIGIN",
    crossOrigin.status === 403 &&
      crossOriginPayload.error.code === "FORBIDDEN_ORIGIN",
  );

  const text = await postJson({
    kind: "text",
    text: "Introduction\n\nShobai keeps 42 and 3.14.",
    language: "en",
  });
  check("pasted text returns 200", text.response.status === 200);
  check("pasted text has source references", text.payload.document.sections[0].sourceRefs[0] === "text:2");
  check("response carries a request id", Boolean(text.response.headers.get("x-request-id")));
  check(
    "adaptation is disabled by default",
    text.payload.document.adaptation?.status === "disabled",
  );

  const adapted = await postJson({
    kind: "text",
    text: "Introduction\n\nShobai keeps 42 and 3.14.",
    language: "en",
    adapt: true,
  });
  check(
    "AI opt-in returns a truthful adaptation status",
    adapted.response.status === 200 &&
      ["not_configured", "complete", "partial", "failed"].includes(
        adapted.payload.document.adaptation?.status,
      ),
  );
  check(
    "AI opt-in preserves the extracted source",
    adapted.payload.document.sections[0].originalText.includes("42 and 3.14") &&
      adapted.payload.document.sections[0].sourceRefs[0] === "text:2",
  );

  const speechStatusResponse = await fetch(SPEECH_ENDPOINT);
  const speechStatus = await speechStatusResponse.json();
  check("speech status returns 200", speechStatusResponse.status === 200);
  check(
    "speech status reports configuration truthfully",
    typeof speechStatus.speech?.configured === "boolean",
  );
  const malformedSpeech = await fetch(SPEECH_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });
  const malformedSpeechPayload = await malformedSpeech.json();
  check(
    "malformed speech JSON returns 400",
    malformedSpeech.status === 400 &&
      malformedSpeechPayload.error.code === "INVALID_REQUEST",
  );

  const oversizedSpeechBody = await fetch(SPEECH_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      language: "en",
      text: "a".repeat(70 * 1024),
    }),
  });
  const oversizedSpeechBodyPayload = await oversizedSpeechBody.json();
  check(
    "oversized speech body returns 413 SPEECH_TOO_LARGE",
    oversizedSpeechBody.status === 413 &&
      oversizedSpeechBodyPayload.error.code === "SPEECH_TOO_LARGE",
  );

  if (!speechStatus.speech.configured) {
    const speech = await fetch(SPEECH_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        language: "bn",
        text: "সবাই একসাথে শিখতে পারে।",
      }),
    });
    const speechPayload = await speech.json();
    check(
      "unconfigured speech returns 503 SPEECH_NOT_CONFIGURED",
      speech.status === 503 &&
        speechPayload.error.code === "SPEECH_NOT_CONFIGURED",
    );
  }

  const empty = await postJson({ kind: "text", text: "  ", language: "en" });
  check("empty text returns 400 EMPTY_INPUT", empty.response.status === 400 && empty.payload.error.code === "EMPTY_INPUT");

  const oversized = await postJson({ kind: "text", text: "a".repeat(60_001), language: "en" });
  check(
    "oversized text returns 413 TEXT_TOO_LARGE",
    oversized.response.status === 413 && oversized.payload.error.code === "TEXT_TOO_LARGE",
  );

  const pdf = await postFile("text.pdf", "application/pdf");
  check("text PDF returns 200", pdf.response.status === 200);
  check("text PDF keeps page references", pdf.payload.document.sections[0].sourceRefs[0] === "page:1");
  check("text PDF reports its byte size", pdf.payload.document.source.byteSize > 0);

  const scanned = await postFile("scanned.pdf", "application/pdf");
  check("scanned PDF OCR returns 200", scanned.response.status === 200);
  check(
    "scanned PDF OCR keeps page references",
    scanned.payload.document.sections[0].sourceRefs[0] === "page:1",
  );
  check(
    "scanned PDF OCR is complete and labelled",
    scanned.payload.document.report.extractionStatus === "complete" &&
      scanned.payload.document.report.warnings.join(" ").includes("machine OCR"),
  );

  const blankScan = await postFile("blank-scan.pdf", "application/pdf");
  check(
    "blank scanned PDF returns 422 NO_TEXT",
    blankScan.response.status === 422 && blankScan.payload.error.code === "NO_TEXT",
  );

  const encrypted = await postFile("encrypted.pdf", "application/pdf");
  check(
    "encrypted PDF returns 422 ENCRYPTED_PDF",
    encrypted.response.status === 422 && encrypted.payload.error.code === "ENCRYPTED_PDF",
  );

  const corrupt = await postFile("corrupt.pdf", "application/pdf");
  check(
    "corrupt PDF returns 422 CORRUPT_FILE",
    corrupt.response.status === 422 && corrupt.payload.error.code === "CORRUPT_FILE",
  );

  const manyPages = await postFile("many-pages.pdf", "application/pdf");
  check(
    "51-page PDF returns 422 TOO_MANY_PAGES",
    manyPages.response.status === 422 && manyPages.payload.error.code === "TOO_MANY_PAGES",
  );

  const unsupported = await postFile("english.png", "image/gif", "en", "notes.gif");
  check(
    "unsupported extension returns 415",
    unsupported.response.status === 415 && unsupported.payload.error.code === "UNSUPPORTED_FILE_TYPE",
  );

  const image = await postFile("bangla.png", "image/png", "bn");
  check("Bangla image OCR returns 200", image.response.status === 200);
  check(
    "Bangla image OCR returns Bangla text",
    image.payload.document.sections.some((section) => section.originalText.includes("সবাই")),
  );
  check(
    "image OCR is marked partial with a warning",
    image.payload.document.report.extractionStatus === "partial" &&
      image.payload.document.report.warnings.length > 0,
  );

  const feedbackOk = await fetch(`${BASE_URL}/api/feedback`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      rating: 5,
      category: "reading-clarity",
      comment: "Smoke test clarity check.",
      context: { surface: "reader", mode: "reading", language: "en" },
    }),
  });
  const feedbackOkPayload = await feedbackOk.json();
  check(
    "clarity feedback returns 200 with no-store",
    feedbackOk.status === 200 &&
      feedbackOkPayload.ok === true &&
      feedbackOk.headers.get("cache-control") === "no-store",
  );

  const feedbackExtra = await fetch(`${BASE_URL}/api/feedback`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      rating: 4,
      category: "general",
      extraField: "disallowed",
      context: { surface: "privacy" },
    }),
  });
  const feedbackExtraPayload = await feedbackExtra.json();
  check(
    "clarity feedback rejects unknown fields",
    feedbackExtra.status === 400 &&
      feedbackExtraPayload.error.code === "INVALID_REQUEST",
  );

  const feedbackOrigin = await fetch(`${BASE_URL}/api/feedback`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://evil.example",
    },
    body: JSON.stringify({
      rating: 4,
      category: "general",
      context: { surface: "privacy" },
    }),
  });
  const feedbackOriginPayload = await feedbackOrigin.json();
  check(
    "cross-origin clarity feedback returns 403 FORBIDDEN_ORIGIN",
    feedbackOrigin.status === 403 &&
      feedbackOriginPayload.error.code === "FORBIDDEN_ORIGIN",
  );

  console.log(`API smoke test passed (${results.length} checks):`);
  for (const name of results) console.log(`  ✓ ${name}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
