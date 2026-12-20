/** Format a list using locale-specific conjunction/disjunction rules. */
export function formatList(
  values: readonly string[],
  locale: string,
  options: Intl.ListFormatOptions = { style: "long", type: "conjunction" }
): string {
  if (typeof Intl === "undefined" || typeof Intl.ListFormat !== "function") {
    throw new Error("Intl.ListFormat is not available in this runtime");
  }
  return new Intl.ListFormat(locale, options).format(values);
}
