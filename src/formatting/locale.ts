const RTL_LANGUAGES = new Set(["ar", "arc", "azb", "ckb", "dv", "fa", "he", "khw", "ks", "ku", "ps", "ur", "yi"]);

/** Returns the writing direction for a locale. An explicit script subtag takes precedence. */
export function getLocaleDirection(locale: string): "ltr" | "rtl" {
  const normalized = Intl.getCanonicalLocales(locale)[0];
  const parts = normalized.split("-");
  const script = parts.find((part) => /^[A-Z][a-z]{3}$/.test(part));
  if (script) return ["Arab", "Hebr", "Thaa", "Nkoo", "Adlm", "Rohg", "Syrc"].includes(script) ? "rtl" : "ltr";
  return RTL_LANGUAGES.has(parts[0].toLowerCase()) ? "rtl" : "ltr";
}
export function isRTL(locale: string): boolean {
  return getLocaleDirection(locale) === "rtl";
}
