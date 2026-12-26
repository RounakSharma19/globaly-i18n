import { describe, expect, it } from "vitest";
import { createNextI18n } from "../next/server";
import { I18n } from "../core/i18n";

const resources: Record<string, Record<string, string>> = {
  en: { title: "Hello" },
  de: { title: "Hallo" },
  fr: { title: "Bonjour" },
};

const config = {
  defaultLang: "en",
  namespaces: ["common"],
  loader: async (locale: string) => resources[locale] || {},
};

describe("Next.js integration", () => {
  it("creates a locale-specific instance with loaded resources", async () => {
    const i18n = await createNextI18n(config, "de");
    expect(i18n.getLanguage()).toBe("de");
    expect(i18n.getServerSnapshot()).toBe("de");
    expect(i18n.t("common:title")).toBe("Hallo");
  });

  it("isolates concurrent server requests by locale", async () => {
    const [english, german, french] = await Promise.all([
      createNextI18n(config, "en"),
      createNextI18n(config, "de"),
      createNextI18n(config, "fr"),
    ]);

    expect(english.t("common:title")).toBe("Hello");
    expect(german.t("common:title")).toBe("Hallo");
    expect(french.t("common:title")).toBe("Bonjour");
    expect(english.getLanguage()).toBe("en");
    expect(german.getLanguage()).toBe("de");
    expect(french.getLanguage()).toBe("fr");
  });


  it("supports serializable resource hydration without a server instance", async () => {
    const serverI18n = await createNextI18n(config, "de");
    const clientI18n = new I18n({
      defaultLang: "en",
      initialLanguage: "de",
      namespaces: ["common"],
      resources: serverI18n.getResources(),
      loader: async (locale: string) => resources[locale] || {},
    });

    expect(clientI18n.getLanguage()).toBe("de");
    expect(clientI18n.getServerSnapshot()).toBe("de");
    expect(clientI18n.t("common:title")).toBe("Hallo");
  });

  it("rejects an empty locale", async () => {
    await expect(createNextI18n(config, " ")).rejects.toThrow(
      "createNextI18n requires a non-empty locale"
    );
  });

  it("loads configured fallback resources for the requested locale", async () => {
    const calls: string[] = [];
    const fallbackConfig = {
      defaultLang: "en",
      fallbackLang: "en",
      namespaces: ["common"],
      loader: async (locale: string) => {
        calls.push(locale);
        return locale === "en" ? { title: "Fallback title" } : {};
      },
    };

    const i18n = await createNextI18n(fallbackConfig, "de");

    expect(i18n.getLanguage()).toBe("de");
    expect(i18n.t("common:title")).toBe("Fallback title");
    expect(calls.sort()).toEqual(["de", "en"]);
  });

  it("does not reload resources supplied for the requested locale", async () => {
    let loaderCalls = 0;
    const i18n = await createNextI18n({
      defaultLang: "en",
      namespaces: ["common"],
      resources: { de: { common: { title: "Preloaded" } } },
      loader: async () => {
        loaderCalls += 1;
        return {};
      },
    }, "de");

    expect(i18n.t("common:title")).toBe("Preloaded");
    expect(loaderCalls).toBe(0);
  });

  it("propagates resource loader failures to the server caller", async () => {
    await expect(createNextI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader: async () => {
        throw new Error("translation backend unavailable");
      },
    }, "de")).rejects.toThrow("translation backend unavailable");
  });

});
