/**
 * Build an ordered locale fallback chain.
 * Example: de-AT -> de -> configured fallbacks -> default language.
 */
export function getFallbackLanguages(
  language: string,
  fallbackLang?: string | string[],
  defaultLang?: string
): string[] {
  const result: string[] = [];
  const add = (locale?: string) => {
    if (locale && !result.includes(locale)) result.push(locale);
  };

  let current = language.replace(/_/g, "-");
  add(current);
  while (current.includes("-")) {
    current = current.slice(0, current.lastIndexOf("-"));
    add(current);
  }

  const configured = Array.isArray(fallbackLang)
    ? fallbackLang
    : fallbackLang
      ? [fallbackLang]
      : [];
  configured.forEach(add);
  add(defaultLang);
  return result;
}
