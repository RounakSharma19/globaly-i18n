import { describe, expect, it } from "vitest";
import { getFallbackLanguages } from "../core/fallback";
import { validateTranslations } from "../validation/validate";

describe("v1.2.0 fallback chains", () => {
  it("orders regional, configured, and default fallbacks without duplicates", () => {
    expect(getFallbackLanguages("de-AT", ["fr", "de", "es"], "en"))
      .toEqual(["de-AT", "de", "fr", "es", "en"]);
  });

  it("supports underscore locale separators", () => {
    expect(getFallbackLanguages("zh_Hant_TW", undefined, "en"))
      .toEqual(["zh-Hant-TW", "zh-Hant", "zh", "en"]);
  });
});

describe("v1.2.0 translation validation", () => {
  it("detects missing, unused, empty, and placeholder mismatch issues", () => {
    const result = validateTranslations(
      { greeting: "Hello {name}", nested: { title: "Title" }, count: "Items {count}" },
      { greeting: "Hallo", nested: { extra: "Extra" }, count: "" }
    );
    expect(result.summary).toEqual({ missing: 1, unused: 1, empty: 1, placeholder: 2 });
    expect(result.valid).toBe(false);
  });

  it("passes when source and target keys and placeholders match", () => {
    const result = validateTranslations(
      { greeting: "Hello {name}", nested: { title: "Title" } },
      { greeting: "Hallo {name}", nested: { title: "Titel" } }
    );
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
  });
});
