import { I18n } from "../core/i18n";
import type { I18nConfig, Translation } from "../types";

/**
 * Create a request-scoped i18n instance for Next.js server rendering.
 *
 * Call this from a Server Component, route handler, or getServerSideProps
 * for each request. Do not cache the returned instance in module scope.
 * The explicit locale wins over automatic detection and is available to
 * React's server snapshot during hydration.
 */
export async function createNextI18n<T extends Record<string, any> = Translation>(
  config: I18nConfig<T>,
  locale: string
): Promise<I18n<T>> {
  if (typeof locale !== "string" || locale.trim().length === 0) {
    throw new TypeError("createNextI18n requires a non-empty locale");
  }

  const i18n = new I18n<T>({
    ...config,
    initialLanguage: locale,
  });

  await i18n.loadLanguage(locale);
  return i18n;
}
