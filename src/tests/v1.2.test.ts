import { describe, expect, it, vi } from "vitest";
import { getFallbackLanguages } from "../core/fallback";
import { formatDisplayName, formatList, formatRelativeTime, compareLocaleStrings } from "../formatting/intl";
import { getLocaleDirection, isRTL } from "../formatting/locale";
import { createOpenAICompatibleProvider } from "../ai/provider";
import { validateTranslationMaps } from "../validation/validate";
import { createI18n } from "../index";

describe("v1.2 localization", () => {
  it("builds ordered fallback chains including script subtags", () => {
    expect(getFallbackLanguages("de-AT", ["en", "de"], "en")).toEqual(["de-AT", "de", "en"]);
    expect(getFallbackLanguages("zh-Hant-TW", undefined, "en")).toEqual(["zh-Hant-TW", "zh-Hant", "zh", "en"]);
  });
  it("uses regional and configured fallback resources in order", async () => {
    const data: Record<string, any> = {
      "de-AT": { greeting: "Servus" },
      de: { greeting: "Hallo", farewell: "Tschüss" },
      en: { greeting: "Hello", fallbackOnly: "Fallback" },
    };
    const i18n = await createI18n({ defaultLang: "en", fallbackLang: "en", loader: async (locale) => data[locale] ?? {} });
    await i18n.setLanguage("de-AT");
    expect(i18n.t("greeting" as any)).toBe("Servus");
    expect(i18n.t("farewell" as any)).toBe("Tschüss");
    expect(i18n.t("fallbackOnly" as any)).toBe("Fallback");
  });
  it("formats relative time, lists and display names", () => {
    expect(formatRelativeTime(-2, "hour", "en")).toContain("2 hours ago");
    expect(formatList(["A", "B"], "en")).toContain("A");
    expect(formatDisplayName("de", "language", "en")).toBe("German");
    expect(compareLocaleStrings("a", "b", "en")).toBeLessThan(0);
  });
  it("detects RTL languages and explicit scripts", () => {
    expect(getLocaleDirection("ar-EG")).toBe("rtl");
    expect(getLocaleDirection("en-Arab")).toBe("rtl");
    expect(getLocaleDirection("en-Latn")).toBe("ltr");
    expect(isRTL("he")).toBe(true);
  });
  it("exposes active locale direction", async () => {
    const i18n = await createI18n({ defaultLang: "ar", loader: async () => ({}) });
    expect(i18n.getDirection()).toBe("rtl");
  });
  it("installs plugins, emits locale changes and disposes plugin subscriptions", async () => {
    const onChange = vi.fn();
    const onDispose = vi.fn();
    const plugin = { name: "test-plugin", install(api: any) {
      const unsubscribe = api.onLanguageChanged(onChange);
      return () => { unsubscribe(); onDispose(); };
    }};
    const i18n = await createI18n({ defaultLang: "en", loader: async () => ({}), plugins: [plugin] });
    await i18n.setLanguage("de");
    expect(onChange).toHaveBeenCalledWith("de");
    i18n.destroy();
    expect(onDispose).toHaveBeenCalledOnce();
  });
  it("validates missing, unused, empty and mismatched placeholders", () => {
    const source = { "common.json": { greeting: "Hi {name}", bye: "Bye", empty: "Text" } };
    const target = { "common.json": { greeting: "Hallo {user}", extra: "Extra", empty: "" } };
    const issues = validateTranslationMaps(source, target, "de");
    expect(issues.map((issue) => issue.type)).toEqual(expect.arrayContaining(["missing", "unused", "empty", "placeholder"]));
  });
  it("uses injected fetch for OpenAI-compatible translation without eager requests", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "Hallo" } }] }), { status: 200 }));
    const provider = createOpenAICompatibleProvider({ apiKey: "test-key", model: "test-model", fetcher: fetcher as typeof fetch });
    expect(fetcher).not.toHaveBeenCalled();
    await expect(provider.translate("Hello", "en", "de")).resolves.toBe("Hallo");
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
