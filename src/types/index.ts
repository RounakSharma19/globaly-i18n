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

export type LanguageDetector = (
  context?: LanguageDetectionContext
) => string | null | undefined;

export interface LanguageStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface I18nConfig<T = Translation> {
  defaultLang: string;
  fallbackLang?: string;
  namespaces?: string[];
  /** Legacy switch: enables the built-in browser/request language detector. */
  detectLanguage?: boolean;
  /** Preferred injectable detector. Takes precedence over detectLanguage. */
  languageDetector?: LanguageDetector;
  /** Optional persistence adapter. Omit to use guarded browser localStorage. */
  storage?: LanguageStorage;
  debug?: boolean;
  loader: Loader;
}
