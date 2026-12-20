import { describe, expect, it } from "vitest";
import { getFallbackLanguages } from "../core/fallback";
import { validateTranslations } from "../validation/validate";
import { createI18n } from "../index";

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


  it("uses regional parents and configured fallback locales at runtime", async () => {
    const data: Record<string, Record<string, unknown>> = {
      de: { title: "Titel aus Deutsch" },
      fr: { description: "Description en français" },
      en: { last: "Default value" },
    };
    const i18n = await createI18n({
      defaultLang: "en",
      initialLanguage: "de-AT",
      fallbackLang: ["fr"],
      namespaces: ["common"],
      loader: async (locale) => data[locale] || {},
    });
    expect(i18n.t("common:title" as any)).toBe("Titel aus Deutsch");
    expect(i18n.t("common:description" as any)).toBe("Description en français");
    expect(i18n.t("common:last" as any)).toBe("Default value");
  });
\ndescribe("v1.2.0 translation validation", () => {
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
