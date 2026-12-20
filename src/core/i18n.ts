import { loadNamespaces } from "../namespaces/namespaceLoader";
import { getNested } from "../utils/nested";
import { interpolate } from "../utils/interpolate";
import { resolvePlural } from "../plural/pluralRules";
import { detectLanguage } from "../detection/detectLanguage";
import { I18nConfig, I18nPlugin } from "../types";
import { NestedKeys } from "../types/nestedKeys";
import { getFallbackLanguages } from "./fallback";

const STORAGE_KEY = "globaly-i18n-language";
export class I18n<T extends Record<string, any> = any> {
  private currentLang: string;
  private translations: Record<string, any> = {};
  private loading = new Map<string, Promise<void>>();
  private cache = new Map<string, any>();
  private listeners = new Set<() => void>();
  private installedPlugins = new Set<string>();
  private pluginDisposers: Array<() => void> = [];

  constructor(private config: I18nConfig<T>) {
    const detectionContext = { ...(config.detectionContext || {}), storage: config.storage };
    const detected = config.languageDetector
      ? config.languageDetector(detectionContext)
      : config.detectLanguage ? detectLanguage(detectionContext) : null;
    this.currentLang = config.initialLanguage || detected || config.defaultLang;
    for (const plugin of config.plugins ?? []) this.use(plugin);
  }
  private notify(): void { this.listeners.forEach((listener) => listener()); }
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getSnapshot = (): string => this.currentLang;
  getServerSnapshot = (): string => this.config.initialLanguage || this.config.defaultLang;
  private async loadResources(lang: string): Promise<void> {
    if (this.translations[lang]) return;
    const pending = this.loading.get(lang);
    if (pending) return pending;
    const task = (async () => {
      if (this.config.namespaces?.length) {
        this.translations[lang] = await loadNamespaces(lang, this.config.namespaces, this.config.loader);
      } else {
        this.translations[lang] = { default: await this.config.loader(lang) };
      }
    })();
    this.loading.set(lang, task);
    try { await task; } finally { this.loading.delete(lang); }
  }
  async ensureLanguageLoaded(lang: string): Promise<void> { await this.loadResources(lang); }
  async ensureFallbacksLoaded(lang = this.currentLang): Promise<void> {
    const chain = getFallbackLanguages(lang, this.config.fallbackLang, this.config.defaultLang);
    await Promise.all(chain.slice(1).map((locale) => this.loadResources(locale)));
  }
  async loadLanguage(lang: string): Promise<void> {
    await this.loadResources(lang);
    await this.ensureFallbacksLoaded(lang);
    if (this.currentLang !== lang) {
      this.currentLang = lang; this.cache.clear(); this.notify();
    }
  }
  async setLanguage(lang: string): Promise<void> {
    await this.loadResources(lang);
    await this.ensureFallbacksLoaded(lang);
    const changed = this.currentLang !== lang;
    this.currentLang = lang;
    const storage = this.config.storage;
    if (storage) {
      try { storage.setItem(STORAGE_KEY, lang); } catch { /* Persistence is optional. */ }
    } else if (typeof window !== "undefined") {
      try { window.localStorage.setItem(STORAGE_KEY, lang); } catch { /* Storage may be unavailable. */ }
    }
    if (changed) { this.cache.clear(); this.notify(); }
  }
  getLanguage(): string { return this.currentLang; }
  getDirection(): "ltr" | "rtl" {
    const { getLocaleDirection } = requireLocaleDirection();
    return getLocaleDirection(this.currentLang);
  }
  getTranslator(lang: string) {
    return <K extends NestedKeys<T>>(key: K, vars?: any) => this.translate(String(key), vars, lang);
  }
  loadNamespace(namespace: string): Promise<void> { return this.loadNamespaceFor(this.currentLang, namespace); }
  async loadNamespaceFor(lang: string, namespace: string): Promise<void> {
    const data = await this.config.loader(lang, namespace);
    if (!this.translations[lang]) this.translations[lang] = {};
    this.translations[lang][namespace] = data;
    this.cache.clear();
  }
  t<K extends NestedKeys<T>>(key: K, vars?: any) { return this.translate(String(key), vars, this.currentLang); }
  use(plugin: I18nPlugin<T>): () => void {
    if (!plugin?.name || typeof plugin.install !== "function") throw new TypeError("A plugin must provide a name and install() function");
    if (this.installedPlugins.has(plugin.name)) return () => undefined;
    this.installedPlugins.add(plugin.name);
    const dispose = plugin.install({
      getLanguage: () => this.currentLang,
      getTranslator: (lang) => (key, vars) => this.translate(key, vars, lang),
      setLanguage: (lang) => this.setLanguage(lang),
      onLanguageChanged: (listener) => this.subscribe(() => listener(this.currentLang)),
    });
    if (typeof dispose === "function") this.pluginDisposers.push(dispose);
    return () => {
      if (!this.installedPlugins.delete(plugin.name)) return;
      const index = this.pluginDisposers.indexOf(dispose as () => void);
      if (index >= 0) this.pluginDisposers.splice(index, 1);
      if (typeof dispose === "function") dispose();
    };
  }
  destroy(): void {
    this.pluginDisposers.splice(0).forEach((dispose) => dispose());
    this.listeners.clear();
    this.installedPlugins.clear();
  }
  private translate(key: string, vars: any, lang: string): any {
    const separator = key.indexOf(":");
    const namespace = separator >= 0 ? key.slice(0, separator) : "default";
    const keyPath = separator >= 0 ? key.slice(separator + 1) : key;
    const cacheKey = `${lang}:${namespace}:${keyPath}`;
    let value: any;
    if (this.cache.has(cacheKey)) value = this.cache.get(cacheKey);
    else {
      const chain = getFallbackLanguages(lang, this.config.fallbackLang, this.config.defaultLang);
      for (const candidate of chain) {
        const candidateValue = getNested(this.translations[candidate]?.[namespace], keyPath);
        if (candidateValue !== undefined && candidateValue !== null) { value = candidateValue; break; }
      }
      if (value === undefined || value === null) {
        if (this.config.debug) console.warn(`[globaly-i18n] Missing translation → ${namespace}:${keyPath}`);
        return keyPath;
      }
      this.cache.set(cacheKey, value);
    }
    if (vars?.count !== undefined) value = resolvePlural(value, vars.count, lang);
    return typeof value === "string" ? interpolate(value, vars) : value;
  }
}
function requireLocaleDirection(): typeof import("../formatting/locale") {
  // Static import is represented by this helper to keep the direction utility isolated.
  return localeDirectionModule;
}
import * as localeDirectionModule from "../formatting/locale";
