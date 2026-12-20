export type Translation = Record<string, any>;

export type Loader = (lang: string, namespace?: string) => Promise<Translation>;

export interface LanguageDetectionContext {
  request?: {
    query?: Record<string, unknown>;
    cookies?: Record<string, unknown>;
    headers?: Record<string, string | string[] | undefined>;
  };
  storage?: LanguageStorage;
}
export type LanguageDetector = (context?: LanguageDetectionContext) => string | null | undefined;
export interface LanguageStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface I18nPlugin<T = Translation> {
  name: string;
  install(i18n: I18nPluginContext<T>): void | (() => void);
}
export interface I18nPluginContext<T = Translation> {
  getLanguage(): string;
  getTranslator(lang: string): (key: string, vars?: any) => any;
  setLanguage(lang: string): Promise<void>;
  onLanguageChanged(listener: (language: string) => void): () => void;
}
export interface I18nConfig<T = Translation> {
  defaultLang: string;
  /** One or more fallback locales, tried in order after locale and its base language. */
  fallbackLang?: string | string[];
  namespaces?: string[];
  detectLanguage?: boolean;
  languageDetector?: LanguageDetector;
  detectionContext?: LanguageDetectionContext;
  initialLanguage?: string;
  storage?: LanguageStorage;
  debug?: boolean;
  loader: Loader;
  /** Optional extensions installed once when the instance is constructed. */
  plugins?: I18nPlugin<T>[];
}
