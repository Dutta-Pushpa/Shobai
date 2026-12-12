import { describe, expect, it } from "vitest";
import {
  captionLanguageCode,
  getSpeechRecognitionConstructor,
  supportsLiveCaptions,
} from "@/lib/captions/capability";

describe("caption capability", () => {
  it("maps caption languages to BCP-47 tags", () => {
    expect(captionLanguageCode("bn")).toBe("bn-BD");
    expect(captionLanguageCode("en")).toBe("en-US");
  });

  it("reports no recognition support outside a browser", () => {
    expect(getSpeechRecognitionConstructor()).toBeNull();
    expect(supportsLiveCaptions()).toBe(false);
  });
});
