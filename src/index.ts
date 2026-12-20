import { I18n } from "./core/i18n";
import { I18nConfig } from "./types";
import { i18nMiddleware } from "./middleware/express";
import { getFallbackLanguages } from "./core/fallback";

export async function createI18n<T extends Record<string, any> = any>(config: I18nConfig<T>) {
  const i18n = new I18n<T>(config);
  await i18n.loadLanguage(i18n.getLanguage());
  return i18n;
}
export { I18n, i18nMiddleware, getFallbackLanguages };
export type {
  I18nConfig, I18nPlugin, I18nPluginContext, LanguageDetectionContext,
  LanguageDetector, LanguageStorage, Loader, Translation,
} from "./types";
export { createGlobalyI18n } from "./createGlobalyI18n";
export { I18nProvider } from "./react/provider";
export { useTranslation } from "./react/useTranslation";
export { formatMessage } from "./formatting/icu";
export type { MessageValues } from "./formatting/icu";
export {
  formatDate, formatTime, formatDateTime, formatNumber, formatCurrency,
  formatPercent, formatUnit, formatRelativeTime, formatList,
  formatDisplayName, compareLocaleStrings,
} from "./formatting/intl";
export type { DateInput } from "./formatting/intl";
export { getLocaleDirection, isRTL } from "./formatting/locale";
export { createOpenAICompatibleProvider } from "./ai/provider";
export type { AITranslationProvider, OpenAICompatibleProviderOptions } from "./ai/provider";
