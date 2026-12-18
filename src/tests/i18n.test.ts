import { describe, it, expect } from "vitest";
import { createI18n, i18nMiddleware } from "../index";

const translations: Record<string, any> = {
  en: {
    common: {
      home: { title: "Welcome {name}", empty: "" },
      cart: { items: { one: "You have {count} item", other: "You have {count} items" } },
    },
  },
  de: {
    common: {
      home: { title: "Willkommen {name}", empty: "" },
      cart: { items: { one: "Du hast {count} Artikel", other: "Du hast {count} Artikel" } },
    },
  },
};

const loader = async (lang: string, ns?: string) => {
  const language = translations[lang];
  if (!language) return {};
  return language[ns || "common"] || {};
};

describe("globaly-i18n foundation", () => {
  it("translates nested keys and interpolates variables", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    expect(i18n.t("common:home.title", { name: "Rounak" })).toBe("Welcome Rounak");
  });

  it("switches languages", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    await i18n.setLanguage("de");
    expect(i18n.t("common:home.title", { name: "Rounak" })).toBe("Willkommen Rounak");
    expect(i18n.getLanguage()).toBe("de");
  });

  it("resolves plural forms independently for each count", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    expect(i18n.t("common:cart.items", { count: 1 })).toBe("You have 1 item");
    expect(i18n.t("common:cart.items", { count: 3 })).toBe("You have 3 items");
  });

  it("preserves valid empty-string translations", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    expect(i18n.t("common:home.empty")).toBe("");
  });

  it("loads and uses fallback language resources", async () => {
    const i18n = await createI18n({
      defaultLang: "de",
      fallbackLang: "en",
      namespaces: ["common"],
      loader,
    });
    await i18n.setLanguage("fr");
    expect(i18n.t("common:home.title", { name: "Rounak" })).toBe("Welcome Rounak");
  });

  it("binds Express translations to each request without changing global language", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    const middleware = i18nMiddleware(i18n);
    const runRequest = (lang: string) => new Promise<any>((resolve, reject) => {
      const req: any = { query: { lang }, headers: {} };
      middleware(req, {}, (error?: unknown) => error ? reject(error) : resolve(req));
    });

    const [englishRequest, germanRequest] = await Promise.all([
      runRequest("en"),
      runRequest("de"),
    ]);

    expect(englishRequest.t("common:home.title", { name: "Rounak" })).toBe("Welcome Rounak");
    expect(germanRequest.t("common:home.title", { name: "Rounak" })).toBe("Willkommen Rounak");
    expect(i18n.getLanguage()).toBe("en");
  });

  it("notifies external-store subscribers after a language change", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    let notifications = 0;
    const unsubscribe = i18n.subscribe(() => { notifications += 1; });

    await i18n.setLanguage("de");

    expect(notifications).toBe(1);
    expect(i18n.getSnapshot()).toBe("de");
    unsubscribe();
    await i18n.setLanguage("en");
    expect(notifications).toBe(1);
  });

  it("supports injected language detection and storage adapters", async () => {
    let persisted = "";
    const storage = {
      getItem: () => null,
      setItem: (_key: string, value: string) => { persisted = value; },
    };
    const i18n = await createI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader,
      languageDetector: () => "de",
      storage,
    });

    expect(i18n.getLanguage()).toBe("de");
    await i18n.setLanguage("en");
    expect(persisted).toBe("en");
  });

  it("uses an explicit initial language for deterministic SSR snapshots", async () => {
    const i18n = await createI18n({
      defaultLang: "en",
      initialLanguage: "de",
      namespaces: ["common"],
      loader,
    });
    expect(i18n.getLanguage()).toBe("de");
    expect(i18n.getServerSnapshot()).toBe("de");
  });

  it("returns the key for missing translations", async () => {
    const i18n = await createI18n({ defaultLang: "en", namespaces: ["common"], loader });
    expect(i18n.t("common:missing.key" as any)).toBe("missing.key");
  });
});
