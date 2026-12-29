import { describe, expect, it, vi } from "vitest";
import { createI18n, createRemoteLoaderPlugin } from "../index";

describe("plugin system and remote loader", () => {
  it("allows a plugin to transform resources before they are stored", async () => {
    const i18n = await createI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader: async () => ({ greeting: "local" }),
      plugins: [{
        name: "decorate",
        load: async (_context, next) => ({
          ...(await next()),
          source: "plugin",
        }),
      }],
    });

    expect(i18n.t("common:greeting")).toBe("local");
    expect(i18n.t("common:source")).toBe("plugin");
  });

  it("supports runtime plugin registration and rejects duplicate names", async () => {
    const i18n = await createI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader: async () => ({ greeting: "hello" }),
    });

    i18n.use({
      name: "runtime",
      load: async (_context, next) => ({ ...(await next()), added: "yes" }),
    });
    await i18n.loadNamespaceFor("en", "extra");
    expect(i18n.t("extra:added")).toBe("yes");
    expect(() => i18n.use({ name: "runtime" })).toThrow(
      'An i18n plugin named "runtime" is already registered'
    );
  });

  it("loads remote JSON resources using the locale and namespace URL", async () => {
    const fetcher = vi.fn(async () => new Response(
      JSON.stringify({ greeting: "Hallo" }),
      { status: 200, headers: { "content-type": "application/json" } }
    ));
    const i18n = await createI18n({
      defaultLang: "de",
      namespaces: ["common"],
      loader: async () => ({}),
      plugins: [createRemoteLoaderPlugin({
        baseUrl: "https://translations.example.test",
        fetcher: fetcher as unknown as typeof fetch,
      })],
    });

    expect(i18n.t("common:greeting")).toBe("Hallo");
    expect(fetcher).toHaveBeenCalledWith(
      "https://translations.example.test/de/common.json",
      { method: "GET", headers: undefined }
    );
  });

  it("falls back to the configured loader when the remote resource is missing", async () => {
    const fetcher = vi.fn(async () => new Response("Not found", { status: 404 }));
    const i18n = await createI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader: async () => ({ greeting: "local fallback" }),
      plugins: [createRemoteLoaderPlugin({
        baseUrl: "https://translations.example.test",
        fetcher: fetcher as unknown as typeof fetch,
      })],
    });

    expect(i18n.t("common:greeting")).toBe("local fallback");
  });

  it("surfaces non-404 HTTP failures", async () => {
    const fetcher = async () => new Response("Unavailable", { status: 503 });
    const create = createI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader: async () => ({}),
      plugins: [createRemoteLoaderPlugin({
        baseUrl: "https://translations.example.test",
        fetcher: fetcher as unknown as typeof fetch,
      })],
    });

    await expect(create).rejects.toThrow("Remote translation request failed (503");
  });

  it("rejects invalid remote payloads", async () => {
    const fetcher = async () => new Response("[]", {
      status: 200,
      headers: { "content-type": "application/json" },
    });
    const create = createI18n({
      defaultLang: "en",
      namespaces: ["common"],
      loader: async () => ({}),
      plugins: [createRemoteLoaderPlugin({
        baseUrl: "https://translations.example.test",
        fetcher: fetcher as unknown as typeof fetch,
      })],
    });

    await expect(create).rejects.toThrow("must be a JSON object");
  });

  it("validates the remote loader base URL", () => {
    expect(() => createRemoteLoaderPlugin({ baseUrl: " " })).toThrow(
      "createRemoteLoaderPlugin requires a non-empty baseUrl"
    );
  });
});
