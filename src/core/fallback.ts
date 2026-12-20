/** Build an ordered fallback chain for a BCP-47 locale. */
export function getFallbackLanguages(locale: string, configured: string | string[] | undefined, defaultLanguage?: string): string[] {
  const configuredList = configured ? (Array.isArray(configured) ? configured : [configured]) : [];
  const parts = locale.split("-");
  const regionalFallbacks: string[] = [];
  while (parts.length > 1) {
    parts.pop();
    regionalFallbacks.push(parts.join("-"));
  }
  return [...new Set([locale, ...regionalFallbacks, ...configuredList, ...(defaultLanguage ? [defaultLanguage] : [])])].filter(Boolean);
}
