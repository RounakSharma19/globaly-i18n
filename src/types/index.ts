import type { I18nPlugin } from "../plugins/types";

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
  fallbackLang?: string | string[];
  namespaces?: string[];
  /** Legacy switch: enables the built-in browser/request language detector. */
  detectLanguage?: boolean;
  /** Preferred injectable detector. Takes precedence over detectLanguage. */
  languageDetector?: LanguageDetector;
  /** Optional request context used by the detector during SSR. */
  detectionContext?: LanguageDetectionContext;
  /** Explicit initial locale, useful for server rendering and hydration. */
  initialLanguage?: string;
  /** Optional persistence adapter. Omit to use guarded browser localStorage. */
  storage?: LanguageStorage;
  /** Preloaded locale resources, useful for serializable SSR-to-client hydration. */
  resources?: Record<string, Record<string, Translation>>;
  /** Resource-loading plugins, executed in registration order. */
  plugins?: I18nPlugin[];
  debug?: boolean;
  loader: Loader;
}
