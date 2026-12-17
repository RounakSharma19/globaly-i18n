import { loadNamespaces } from "../namespaces/namespaceLoader";
import { getNested } from "../utils/nested";
import { interpolate } from "../utils/interpolate";
import { resolvePlural } from "../plural/pluralRules";
import { detectLanguage } from "../detection/detectLanguage";
import { I18nConfig } from "../types";
import { NestedKeys } from "../types/nestedKeys";

export class I18n<T extends Record<string, any> = any> {
  private currentLang: string;
  private fallbackLang?: string;
  private translations: Record<string, any> = {};
  private loading = new Map<string, Promise<void>>();
  private cache = new Map<string, any>();

  constructor(private config: I18nConfig<T>) {
    const detected = config.detectLanguage ? detectLanguage() : config.defaultLang;
    this.currentLang = detected || config.defaultLang;
    this.fallbackLang = config.fallbackLang;
  }

  private async loadResources(lang: string): Promise<void> {
    if (this.translations[lang]) return;

    const pending = this.loading.get(lang);
    if (pending) return pending;

    const task = (async () => {
      if (this.config.namespaces?.length) {
        this.translations[lang] = await loadNamespaces(
          lang,
          this.config.namespaces,
          this.config.loader
        );
      } else {
        const data = await this.config.loader(lang);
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

  /** Load resources without changing the instance's active language. */
  async ensureLanguageLoaded(lang: string): Promise<void> {
    await this.loadResources(lang);
  }

  async loadLanguage(lang: string): Promise<void> {
    await this.loadResources(lang);
    this.currentLang = lang;
    this.cache.clear();
  }

  async setLanguage(lang: string): Promise<void> {
    await this.loadResources(lang);
    this.currentLang = lang;

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("globaly-i18n-language", lang);
      } catch {
        // Storage can be unavailable in private browsing or restricted contexts.
      }
    }

    this.cache.clear();
  }

  getLanguage(): string {
    return this.currentLang;
  }

  /** Return a translator bound to one language without mutating shared state. */
  getTranslator(lang: string) {
    return <K extends NestedKeys<T>>(key: K, vars?: any) =>
      this.translate(String(key), vars, lang);
  }

  async loadNamespace(namespace: string): Promise<void> {
    const lang = this.currentLang;
    const data = await this.config.loader(lang, namespace);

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
      value = getNested(this.translations[lang]?.[namespace], keyPath);

      if ((value === undefined || value === null) && this.fallbackLang) {
        value = getNested(
          this.translations[this.fallbackLang]?.[namespace],
          keyPath
        );
      }

      if (value === undefined || value === null) {
        if (this.config.debug) {
          console.warn(`[globaly-i18n] Missing translation → ${namespace}:${keyPath}`);
        }
        return keyPath;
      }

      // Cache the source message, not the count-specific plural result.
      this.cache.set(cacheKey, value);
    }

    if (vars?.count !== undefined) {
      value = resolvePlural(value, vars.count, lang);
    }

    return typeof value === "string" ? interpolate(value, vars) : value;
  }
}
