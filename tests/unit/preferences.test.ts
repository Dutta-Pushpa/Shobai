import { describe, expect, it } from "vitest";
import { preferencesSchema } from "@/lib/validation/input";
import { defaultAccessPreferences } from "@/types/preferences";

describe("stored preference theme", () => {
  it("accepts the default preferences", () => {
    expect(preferencesSchema.safeParse(defaultAccessPreferences).success).toBe(
      true,
    );
  });

  it("defaults the theme to system for preferences saved before dark mode", () => {
    const legacyPreferences: Record<string, unknown> = {
      ...defaultAccessPreferences,
    };
    delete legacyPreferences.theme;
    const result = preferencesSchema.safeParse(legacyPreferences);

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.theme).toBe("system");
  });

  it("accepts every explicit theme choice", () => {
    for (const theme of ["system", "light", "dark"] as const) {
      const result = preferencesSchema.safeParse({
        ...defaultAccessPreferences,
        theme,
      });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.theme).toBe(theme);
    }
  });

  it("rejects an unknown theme value", () => {
    const result = preferencesSchema.safeParse({
      ...defaultAccessPreferences,
      theme: "sepia",
    });
    expect(result.success).toBe(false);
  });
});
