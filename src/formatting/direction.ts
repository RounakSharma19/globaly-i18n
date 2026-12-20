const RTL_LANGUAGE_CODES = new Set([
  "ar", "arc", "ary", "arz", "azb", "ckb", "dv", "fa", "he", "khw",
  "ks", "ku", "ps", "ur", "yi",
]);

/** Resolve text direction from the language subtag. */
export function getLocaleDirection(locale: string): "ltr" | "rtl" {
  const normalized = locale.replace(/_/g, "-").toLowerCase();
  const language = normalized.split("-")[0];
  const script = normalized.split("-").find((part) => /^[a-z]{4}$/i.test(part));
  if (script) {
    const scriptCode = script.toLowerCase();
    if (["arab", "hebr", "thaa", "nkoo", "adlm", "rohg", "syrc"].includes(scriptCode)) return "rtl";
    if (["latn", "cyrl", "grek", "armn", "geor", "deva"].includes(scriptCode)) return "ltr";
  }
  return RTL_LANGUAGE_CODES.has(language) ? "rtl" : "ltr";
}

/** Whether a locale uses a right-to-left writing direction. */
export function isRTL(locale: string): boolean {
  return getLocaleDirection(locale) === "rtl";
}
