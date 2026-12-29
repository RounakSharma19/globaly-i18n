import { I18n } from "./core/i18n";
import { I18nConfig } from "./types";
import { i18nMiddleware } from "./middleware/express";

export async function createI18n<T extends Record<string, any> = any>(
  config: I18nConfig<T>
) {
  const i18n = new I18n<T>(config);
  const initialLanguage = i18n.getLanguage();
  await i18n.loadLanguage(initialLanguage);
  return i18n;
}

export { I18n };
export { getFallbackLanguages } from "./core/fallback";
export { validateTranslations } from "./validation/validate";
export type { ValidationIssue, ValidationIssueType, ValidationResult } from "./validation/validate";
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

export { formatRelativeTime, formatRelativeDate } from "./formatting/relativeTime";
export { formatList } from "./formatting/list";
export { formatDisplayName } from "./formatting/displayNames";
export { getLocaleDirection, isRTL } from "./formatting/direction";

export { formatMessage } from "./formatting/icu";
export type { MessagePart, MessageValue, MessageValues } from "./formatting/icu";

export { createRemoteLoaderPlugin } from "./plugins/remoteLoader";
export type { RemoteLoaderOptions } from "./plugins/remoteLoader";
export type { I18nPlugin, PluginLoadContext, PluginNext } from "./plugins/types";
