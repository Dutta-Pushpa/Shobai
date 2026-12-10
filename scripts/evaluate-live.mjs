import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { scoreCase, summarize } from "./eval-metrics.mjs";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const REQUIRE_LIVE = process.argv.includes("--require-live");
const ARTIFACT_DIRECTORY = path.join(
  process.cwd(),
  "tests",
  "artifacts",
  "live-evaluation",
);
const CASES_PATH = path.join(
  process.cwd(),
  "tests",
  "fixtures",
  "evaluation",
  "cases.json",
);
const RUN_ID = new Date().toISOString().replace(/[:.]/g, "-");
const REPORT_PATH = path.join(ARTIFACT_DIRECTORY, `${RUN_ID}.json`);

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

async function request(pathname, init) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  const started = performance.now();

  try {
    const response = await fetch(`${BASE_URL}${pathname}`, {
      ...init,
      signal: controller.signal,
    });
    const body = Buffer.from(await response.arrayBuffer());
    return {
      response,
      body,
      durationMs: Math.round(performance.now() - started),
    };
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(buffer) {
  return JSON.parse(buffer.toString("utf8"));
}

function generatedText(document) {
  if (!Array.isArray(document?.sections)) return "";
  return document.sections
    .flatMap((section) => [
      section.simpleText,
      ...(Array.isArray(section.keyPoints) ? section.keyPoints : []),
      ...(Array.isArray(section.definitions)
        ? section.definitions.map(
            (definition) => `${definition.term}: ${definition.explanation}`,
          )
        : []),
    ])
    .filter((value) => typeof value === "string" && value.trim())
    .join("\n");
}

function missingTokens(tokens, text) {
  return (tokens ?? []).filter((token) => !text.includes(token));
}

async function evaluateAi(cases) {
  const results = [];

  for (const item of cases) {
    try {
      const { response, body, durationMs } = await request("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "text",
          text: item.text,
          language: item.language,
          title: item.title,
          adapt: true,
        }),
      });
      const payload = parseJson(body);
      const document = payload.document;
      const sourceText = Array.isArray(document?.sections)
        ? document.sections.map((section) => section.originalText).join("\n")
        : "";
      const generated = generatedText(document);
      const adaptationStatus = document?.adaptation?.status ?? "unknown";
      const adapted = ["complete", "partial"].includes(adaptationStatus);

      results.push({
        id: item.id,
        language: item.language,
        httpStatus: response.status,
        durationMs,
        adaptationStatus,
        adapted,
        sourceCheck: "required tokens only",
        sourcePreserved: missingTokens(item.mustPreserve, sourceText).length === 0,
        missingSourceTokens: missingTokens(item.mustPreserve, sourceText),
        missingGeneratedTokens: adapted
          ? missingTokens(item.mustPreserve, generated)
          : null,
        score: adapted ? scoreCase(item, sourceText, generated) : null,
        model: document?.adaptation?.model ?? null,
        adaptationWarnings: document?.adaptation?.warnings ?? [],
        generatedOutputs: document?.report?.generatedOutputs ?? [],
        warnings: document?.report?.warnings ?? [],
        originalText: sourceText,
        generatedText: generated,
        uncertaintyNotes: Array.isArray(document?.sections)
          ? document.sections.flatMap((section) => section.uncertainties ?? [])
          : [],
      });
    } catch (error) {
      results.push({
        id: item.id,
        language: item.language,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return results;
}

async function evaluateSpeech(cases) {
  const statusResult = await request("/api/speech");
  const statusPayload = parseJson(statusResult.body);
  const capability = statusPayload.speech ?? { configured: false };
  const configured = Boolean(capability.configured);
  const results = [];

  if (!configured) {
    return { capability, configured, results };
  }

  for (const item of cases) {
    try {
      const { response, body, durationMs } = await request("/api/speech", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: item.language,
          text: item.text,
          sectionId: `eval-${item.id}`,
        }),
      });

      let audioFile = null;
      if (response.ok && body.byteLength > 0) {
        audioFile = path.join(ARTIFACT_DIRECTORY, `${RUN_ID}-${item.id}.mp3`);
        await writeFile(audioFile, body);
      }

      let errorCode = null;
      if (!response.ok) {
        try {
          errorCode = parseJson(body)?.error?.code ?? null;
        } catch {
          errorCode = null;
        }
      }

      results.push({
        id: item.id,
        language: item.language,
        httpStatus: response.status,
        durationMs,
        contentType: response.headers.get("content-type"),
        bytes: body.byteLength,
        voice: response.headers.get("x-speech-voice"),
        audioFile,
        errorCode,
      });
    } catch (error) {
      results.push({
        id: item.id,
        language: item.language,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return { capability, configured, results };
}

async function main() {
  await waitForServer();
  const cases = JSON.parse(await readFile(CASES_PATH, "utf8"));
  await mkdir(ARTIFACT_DIRECTORY, { recursive: true });

  const aiResults = await evaluateAi(cases);
  // Speech is billed per character, so only cases marked for it are synthesized.
  const speech = await evaluateSpeech(cases.filter((item) => item.speech === true));
  const aiSummary = summarize(aiResults.map((result) => result.score));

  const aiConfigured = aiResults.some(
    (result) =>
      result.adaptationStatus &&
      !["disabled", "not_configured", "unknown"].includes(
        result.adaptationStatus,
      ),
  );
  const liveFailures = [
    ...aiResults.filter((result) => (result.httpStatus ?? 0) >= 400),
    ...speech.results.filter((result) => (result.httpStatus ?? 0) >= 400),
  ];
  const aiProviderFailures = aiResults.filter(
    (result) => result.adaptationStatus === "failed",
  ).length;

  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    requireLive: REQUIRE_LIVE,
    corpus: path.relative(process.cwd(), CASES_PATH),
    ai: {
      configured: aiConfigured,
      failures: aiProviderFailures,
      summary: aiSummary,
      results: aiResults,
    },
    speech,
    liveFailures: liveFailures.length,
    humanReview:
      "Not recorded by this script. Use PROVIDER_EVALUATION.md and listen to any saved audio files.",
  };

  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));

  console.log("Live provider evaluation");
  console.log(`AI cases: ${cases.length}`);
  for (const result of aiResults) {
    if (result.error) {
      console.log(`  ${result.id}: error - ${result.error}`);
    } else {
      console.log(
        `  ${result.id}: HTTP ${result.httpStatus} | adaptation ${result.adaptationStatus} | ${result.durationMs} ms | required source tokens ${result.sourcePreserved}${
          result.score
            ? ` | recall ${result.score.preservationRecall} | ${result.score.pass ? "PASS" : "FAIL"}`
            : ""
        }`,
      );
      if (result.score?.inventedNumbers.length > 0) {
        console.log(`    invented numbers: ${result.score.inventedNumbers.join(", ")}`);
      }
      if (result.score?.forbiddenHits.length > 0) {
        console.log(`    forbidden content: ${result.score.forbiddenHits.join(", ")}`);
      }
      if (result.missingGeneratedTokens?.length > 0) {
        console.log(
          `    generated output missing tokens: ${result.missingGeneratedTokens.join(", ")}`,
        );
      }
    }
  }

  if (aiSummary.scoredCases > 0) {
    console.log("AI summary:", JSON.stringify(aiSummary));
  }

  if (speech.configured) {
    console.log(
      `Speech: ${speech.capability.provider ?? "configured"} | ${speech.capability.voices?.bn ?? "?"} / ${speech.capability.voices?.en ?? "?"}`,
    );
    for (const result of speech.results) {
      if (result.error) {
        console.log(`  ${result.id}: error - ${result.error}`);
      } else if (result.httpStatus === 200) {
        console.log(
          `  ${result.id}: HTTP 200 | ${result.durationMs} ms | ${result.bytes} bytes | ${result.voice ?? "voice unknown"}`,
        );
      } else {
        console.log(
          `  ${result.id}: HTTP ${result.httpStatus} | ${result.errorCode ?? "error"}`,
        );
      }
    }
  } else {
    console.log(
      "Speech: not configured; synthesis skipped. Set TTS_PROVIDER, TTS_API_KEY, and TTS_REGION.",
    );
  }

  if (!aiConfigured) {
    console.log(
      "AI: not configured; adaptation was skipped. Set AI_API_URL, AI_API_KEY, and AI_MODEL.",
    );
  }

  console.log(`Report: ${path.relative(process.cwd(), REPORT_PATH)}`);
  console.log(
    "Human listening/scoring is still required. This script measures transport and output, not usability or pronunciation quality.",
  );

  if (REQUIRE_LIVE && (!aiConfigured || !speech.configured)) {
    throw new Error(
      "Live evaluation required both AI and speech providers to be configured.",
    );
  }
  if (liveFailures.length > 0) {
    throw new Error(
      `${liveFailures.length} live request(s) returned an HTTP error; inspect the report.`,
    );
  }
  if (aiProviderFailures > 0) {
    throw new Error(
      `${aiProviderFailures} adaptation request(s) returned a failed status; inspect the report.`,
    );
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

