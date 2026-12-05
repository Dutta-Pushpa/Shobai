import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { handleExtract } from "@/lib/api/extract-handler";
import { INPUT_LIMITS } from "@/lib/config";
import { resetRateLimits } from "@/lib/security/rate-limit";
import type { ExtractFailure, ExtractSuccess } from "@/types/api";

const ENDPOINT = "http://localhost/api/extract";

function fixturePart(name: string): BlobPart {
  const bytes = readFileSync(path.join(process.cwd(), "tests", "fixtures", name));
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

function postJson(body: unknown): Promise<Response> {
  return handleExtract(
    new Request(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

async function readPayload<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

beforeEach(() => {
  resetRateLimits();
});

describe("POST /api/extract", () => {
  it("extracts pasted text", async () => {
    const response = await postJson({
      kind: "text",
      text: "Introduction\n\nShobai keeps numbers like 42.",
      language: "en",
      title: "Example",
    });
    const payload = await readPayload<ExtractSuccess>(response);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(payload.ok).toBe(true);
    expect(payload.document.title).toBe("Example");
    expect(payload.document.sections).toHaveLength(1);
    expect(payload.document.adaptation?.status).toBe("disabled");
  });

  it("keeps source-only output when AI adaptation has no provider", async () => {
    const previousUrl = process.env.AI_API_URL;
    const previousKey = process.env.AI_API_KEY;
    const previousModel = process.env.AI_MODEL;
    delete process.env.AI_API_URL;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;

    try {
      const response = await postJson({
        kind: "text",
        text: "The source stays visible even when adaptation is unavailable.",
        language: "en",
        adapt: true,
      });
      const payload = await readPayload<ExtractSuccess>(response);

      expect(response.status).toBe(200);
      expect(payload.document.adaptation?.status).toBe("not_configured");
      expect(payload.document.sections[0].originalText).toContain(
        "source stays visible",
      );
      expect(payload.document.sections[0].simpleText).toBeUndefined();
    } finally {
      if (previousUrl === undefined) delete process.env.AI_API_URL;
      else process.env.AI_API_URL = previousUrl;
      if (previousKey === undefined) delete process.env.AI_API_KEY;
      else process.env.AI_API_KEY = previousKey;
      if (previousModel === undefined) delete process.env.AI_MODEL;
      else process.env.AI_MODEL = previousModel;
    }
  });

  it("rejects empty text", async () => {
    const response = await postJson({
      kind: "text",
      text: "   ",
      language: "en",
    });
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("EMPTY_INPUT");
    expect(payload.error.nextStep).toBeTruthy();
  });

  it("rejects text over the limit", async () => {
    const response = await postJson({
      kind: "text",
      text: "a".repeat(60_001),
      language: "en",
    });
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(413);
    expect(payload.error.code).toBe("TEXT_TOO_LARGE");
  });

  it("rejects an oversized JSON body without content-length", async () => {
    const response = await handleExtract(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "text",
          text: "a".repeat(INPUT_LIMITS.maxTextBytes + 20_000),
          language: "en",
        }),
      }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(413);
    expect(payload.error.code).toBe("TEXT_TOO_LARGE");
  });

  it("rejects an oversized multipart body without content-length", async () => {
    const form = new FormData();
    form.set(
      "file",
      new File(
        [new Uint8Array(INPUT_LIMITS.maxFileBytes + 1_100_000)],
        "oversized.pdf",
        { type: "application/pdf" },
      ),
    );
    form.set("language", "en");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(413);
    expect(payload.error.code).toBe("FILE_TOO_LARGE");
  });

  it("rejects malformed JSON", async () => {
    const response = await handleExtract(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not valid json",
      }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("INVALID_REQUEST");
  });

  it("rejects an unsupported content type", async () => {
    const response = await handleExtract(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "hello",
      }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("INVALID_REQUEST");
  });

  it("rejects a cross-site browser origin before processing", async () => {
    const response = await handleExtract(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({
          kind: "text",
          text: "This should not be processed.",
          language: "en",
        }),
      }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(403);
    expect(payload.error.code).toBe("FORBIDDEN_ORIGIN");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("extracts an uploaded text PDF", async () => {
    const form = new FormData();
    form.set("file", new File([fixturePart("text.pdf")], "text.pdf", { type: "application/pdf" }));
    form.set("language", "en");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractSuccess>(response);

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.document.source).toMatchObject({
      kind: "pdf",
      pageCount: 2,
    });
    expect(payload.document.sections[0].sourceRefs).toEqual(["page:1"]);
  });

  it("OCRs an uploaded scanned PDF", async () => {
    const form = new FormData();
    form.set("file", new File([fixturePart("scanned.pdf")], "scanned.pdf", { type: "application/pdf" }));
    form.set("language", "en");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractSuccess>(response);

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.document.report.extractionStatus).toBe("complete");
    expect(payload.document.sections[0].sourceRefs).toEqual(["page:1"]);
    expect(payload.document.sections[0].originalText).toContain(
      "Shobai reads this page.",
    );
    expect(payload.document.report.warnings.join(" ")).toContain("machine OCR");
  });

  it("returns an actionable error when a scanned PDF has no readable text", async () => {
    const form = new FormData();
    form.set("file", new File([fixturePart("blank-scan.pdf")], "blank-scan.pdf", { type: "application/pdf" }));
    form.set("language", "en");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(422);
    expect(payload.error.code).toBe("NO_TEXT");
    expect(payload.error.nextStep).toContain("clearer");
  });

  it("keeps multipart source-only output when adaptation has no provider", async () => {
    const previousUrl = process.env.AI_API_URL;
    const previousKey = process.env.AI_API_KEY;
    const previousModel = process.env.AI_MODEL;
    delete process.env.AI_API_URL;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;

    try {
      const form = new FormData();
      form.set(
        "file",
        new File([fixturePart("text.pdf")], "text.pdf", {
          type: "application/pdf",
        }),
      );
      form.set("language", "en");
      form.set("adapt", "true");

      const response = await handleExtract(
        new Request(ENDPOINT, { method: "POST", body: form }),
      );
      const payload = await readPayload<ExtractSuccess>(response);

      expect(response.status).toBe(200);
      expect(payload.document.adaptation?.status).toBe("not_configured");
      expect(payload.document.sections[0].originalText).toContain(
        "Shobai extraction test page one.",
      );
      expect(payload.document.sections[0].simpleText).toBeUndefined();
    } finally {
      if (previousUrl === undefined) delete process.env.AI_API_URL;
      else process.env.AI_API_URL = previousUrl;
      if (previousKey === undefined) delete process.env.AI_API_KEY;
      else process.env.AI_API_KEY = previousKey;
      if (previousModel === undefined) delete process.env.AI_MODEL;
      else process.env.AI_MODEL = previousModel;
    }
  });

  it("rejects an invalid multipart adapt flag", async () => {
    const form = new FormData();
    form.set(
      "file",
      new File([fixturePart("text.pdf")], "text.pdf", {
        type: "application/pdf",
      }),
    );
    form.set("language", "en");
    form.set("adapt", "yes");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("INVALID_REQUEST");
  });

  it("rejects unsupported file extensions", async () => {
    const form = new FormData();
    form.set("file", new File([fixturePart("english.png")], "notes.gif", { type: "image/gif" }));
    form.set("language", "en");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(415);
    expect(payload.error.code).toBe("UNSUPPORTED_FILE_TYPE");
  });

  it("rejects content that does not match its extension", async () => {
    const form = new FormData();
    form.set("file", new File([fixturePart("text.pdf")], "image.png", { type: "image/png" }));
    form.set("language", "en");

    const response = await handleExtract(
      new Request(ENDPOINT, { method: "POST", body: form }),
    );
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(415);
    expect(payload.error.code).toBe("FILE_TYPE_MISMATCH");
  });

  it("rate-limits repeated requests", async () => {
    for (let index = 0; index < 30; index += 1) {
      const response = await postJson({ kind: "text", text: "", language: "en" });
      expect(response.status).toBe(400);
    }

    const response = await postJson({
      kind: "text",
      text: "One more request.",
      language: "en",
    });
    const payload = await readPayload<ExtractFailure>(response);

    expect(response.status).toBe(429);
    expect(payload.error.code).toBe("RATE_LIMITED");
    expect(response.headers.get("retry-after")).toBeTruthy();
  });
});
