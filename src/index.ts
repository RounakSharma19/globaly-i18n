import { I18n } from "./core/i18n";
import { I18nConfig } from "./types";
import { i18nMiddleware } from "./middleware/express";

export async function createI18n<T extends Record<string, any> = any>(
  config: I18nConfig<T>
) {
  const i18n = new I18n<T>(config);
  const initialLanguage = i18n.getLanguage();

  await i18n.loadLanguage(initialLanguage);

  if (config.fallbackLang && config.fallbackLang !== initialLanguage) {
    await i18n.ensureLanguageLoaded(config.fallbackLang);
  }

  return i18n;
}

export { I18n };
export { i18nMiddleware };
export type {
  I18nConfig,
  LanguageDetectionContext,
  LanguageDetector,
  LanguageStorage,
  Loader,
  Translation,
} from "./types";
export { createGlobalyI18n } from "./createGlobalyI18n";
export { I18nProvider } from "./react/provider";
export { useTranslation } from "./react/useTranslation";

export { formatMessage } from "./formatting/icu";
export type { MessageValues } from "./formatting/icu";
export {
  formatDate,
  formatTime,
  formatDateTime,
  formatNumber,
  formatCurrency,
  formatPercent,
  formatUnit,
} from "./formatting/intl";
export type { DateInput } from "./formatting/intl";
