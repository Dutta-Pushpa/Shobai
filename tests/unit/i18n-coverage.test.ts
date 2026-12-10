import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BN_STRINGS } from "@/lib/i18n/messages";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Every literal passed to `t("...")` in the UI must have a Bangla entry. */
function uiKeys(): string[] {
  const keys = new Set<string>();
  const files = [...sourceFiles("app"), ...sourceFiles("components")];
  for (const file of files) {
    if (file.includes(`${join("app", "spike")}`)) continue;
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)+)"\s*[,)]/g)) {
      keys.add(JSON.parse(`"${match[1]}"`) as string);
    }
  }
  return [...keys].sort();
}

describe("Bangla UI translation coverage", () => {
  it("has a Bangla string for every t() literal in app and components", () => {
    const missing = uiKeys().filter((key) => !(key in BN_STRINGS));
    expect(missing).toEqual([]);
  });

  it("does not use English text as a Bangla translation", () => {
    // Keys that are legitimately the same in both languages.
    const allowed = new Set(["English", "EN (UI)"]);
    const untranslated = uiKeys().filter((key) => {
      const value = BN_STRINGS[key];
      return value !== undefined && !allowed.has(key) && !/[\u0980-\u09ff]/u.test(value);
    });
    expect(untranslated).toEqual([]);
  });
});
