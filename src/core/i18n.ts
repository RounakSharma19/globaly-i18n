import { loadNamespaces } from "../namespaces/namespaceLoader";
import { getNested } from "../utils/nested";
import { interpolate } from "../utils/interpolate";
import { resolvePlural } from "../plural/pluralRules";
import { detectLanguage } from "../detection/detectLanguage";
import { I18nConfig } from "../types";
import { NestedKeys } from "../types/nestedKeys";
import type { I18nPlugin, PluginLoadContext, PluginNext } from "../plugins/types";
import { getFallbackLanguages } from "./fallback";

const STORAGE_KEY = "globaly-i18n-language";

export class I18n<T extends Record<string, any> = any> {
  private currentLang: string;
  private fallbackLang: string[];
  private translations: Record<string, any> = {};
  private loading = new Map<string, Promise<void>>();
  private cache = new Map<string, any>();
  private listeners = new Set<() => void>();
  private plugins: I18nPlugin[] = [];

  constructor(private config: I18nConfig<T>) {
    const detectionContext = {
      ...(config.detectionContext || {}),
      storage: config.storage,
    };
    const detected = config.languageDetector
      ? config.languageDetector(detectionContext)
      : config.detectLanguage
        ? detectLanguage(detectionContext)
        : null;
    this.currentLang = config.initialLanguage || detected || config.defaultLang;
    this.translations = config.resources ? { ...config.resources } : {};
    this.fallbackLang = config.fallbackLang
      ? (Array.isArray(config.fallbackLang) ? config.fallbackLang : [config.fallbackLang])
      : [];

    for (const plugin of config.plugins || []) this.use(plugin);
  }

  /** Register a resource-loading plugin on this instance. */
  use(plugin: I18nPlugin): this {
    if (!plugin || typeof plugin.name !== "string" || !plugin.name.trim()) {
      throw new TypeError("An i18n plugin must have a non-empty name");
    }
    if (this.plugins.some((registered) => registered.name === plugin.name)) {
      throw new Error(`An i18n plugin named "${plugin.name}" is already registered`);
    }
    this.plugins.push(plugin);
    return this;
  }

  private async loadTranslation(
    locale: string,
    namespace?: string
  ): Promise<Record<string, any>> {
    const context: PluginLoadContext = { locale, namespace };
    const run = (index: number): Promise<Record<string, any>> => {
      const plugin = this.plugins[index];
      if (!plugin) return this.config.loader(locale, namespace);
      if (!plugin.load) return run(index + 1);
      const next: PluginNext = () => run(index + 1);
      return plugin.load(context, next);
    };
    return run(0);
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }

  /** Subscribe to language changes. Compatible with React useSyncExternalStore. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Stable primitive snapshot for external-store consumers. */
  getSnapshot = (): string => this.currentLang;

  /** Deterministic server snapshot; pass initialLanguage to hydrate a request locale. */
  getServerSnapshot = (): string =>
    this.config.initialLanguage || this.config.defaultLang;

  private async loadResources(lang: string): Promise<void> {
    if (this.translations[lang]) return;

    const pending = this.loading.get(lang);
    if (pending) return pending;

    const task = (async () => {
      if (this.config.namespaces?.length) {
        const resources: Record<string, any> = {};
        for (const namespace of this.config.namespaces) {
          resources[namespace] = await this.loadTranslation(lang, namespace);
        }
        this.translations[lang] = resources;
      } else {
        const data = await this.loadTranslation(lang);
        this.translations[lang] = { default: data };
      }
    })();

    this.loading.set(lang, task);
    try {
      await task;
    } finally {
      this.loading.delete(lang);
    }
  }

  private getFallbackChain(lang: string): string[] {
    return getFallbackLanguages(lang, this.fallbackLang, this.config.defaultLang);
  }

  private async loadFallbackResources(lang: string): Promise<void> {
    const chain = this.getFallbackChain(lang);
    await Promise.all(chain.map((locale) => this.loadResources(locale)));
  }

  /** Load resources without changing the instance's active language. */
  async ensureLanguageLoaded(lang: string): Promise<void> {
    await this.loadFallbackResources(lang);
  }

  async loadLanguage(lang: string): Promise<void> {
    await this.loadFallbackResources(lang);
    if (this.currentLang !== lang) {
      this.currentLang = lang;
      this.cache.clear();
      this.notify();
    }
  }

  async setLanguage(lang: string): Promise<void> {
    await this.loadFallbackResources(lang);
    const changed = this.currentLang !== lang;
    this.currentLang = lang;

    const storage = this.config.storage;
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, lang);
      } catch {
        // Persistence is optional; language switching must still succeed.
      }
    } else if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Storage can be unavailable in private browsing or restricted contexts.
      }
    }

    if (changed) {
      this.cache.clear();
      this.notify();
    }
  }

  getLanguage(): string {
    return this.currentLang;
  }

  /** Return a serializable snapshot of loaded locale resources for SSR hydration. */
  getResources(): Record<string, Record<string, any>> {
    return Object.fromEntries(
      Object.entries(this.translations).map(([locale, namespaces]) => [
        locale,
        { ...namespaces },
      ])
    );
  }

  /** Return a translator bound to one language without mutating shared state. */
  getTranslator(lang: string) {
    return <K extends NestedKeys<T>>(key: K, vars?: any) =>
      this.translate(String(key), vars, lang);
  }

  loadNamespace(namespace: string): Promise<void> {
    return Promise.all(
      this.getFallbackChain(this.currentLang).map((locale) =>
        this.loadNamespaceFor(locale, namespace)
      )
    ).then(() => undefined);
  }

  /** Load a namespace for a specific locale without changing the active locale. */
  async loadNamespaceFor(lang: string, namespace: string): Promise<void> {
    const data = await this.loadTranslation(lang, namespace);
    if (!this.translations[lang]) this.translations[lang] = {};
    this.translations[lang][namespace] = data;
    this.cache.clear();
  }

  t<K extends NestedKeys<T>>(key: K, vars?: any) {
    return this.translate(String(key), vars, this.currentLang);
  }

  private translate(key: string, vars: any, lang: string): any {
    const separator = key.indexOf(":");
    const namespace = separator >= 0 ? key.slice(0, separator) : "default";
    const keyPath = separator >= 0 ? key.slice(separator + 1) : key;
    const cacheKey = `${lang}:${namespace}:${keyPath}`;

    let value: any;
    if (this.cache.has(cacheKey)) {
      value = this.cache.get(cacheKey);
    } else {
      value = undefined;
      for (const locale of this.getFallbackChain(lang)) {
        const candidate = getNested(this.translations[locale]?.[namespace], keyPath);
        if (candidate !== undefined && candidate !== null) {
          value = candidate;
          break;
        }
      }

      if (value === undefined || value === null) {
        if (this.config.debug) {
          console.warn(`[globaly-i18n] Missing translation → ${namespace}:${keyPath}`);
        }
        return keyPath;
      }

      this.cache.set(cacheKey, value);
    }

    if (vars?.count !== undefined) {
      value = resolvePlural(value, vars.count, lang);
    }

    return typeof value === "string" ? interpolate(value, vars) : value;
  }
}
