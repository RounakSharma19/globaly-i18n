/** Return a locale-aware display name for a code or identifier. */
export function formatDisplayName(
  value: string,
  locale: string,
  type: Intl.DisplayNamesOptions["type"],
  options: Omit<Intl.DisplayNamesOptions, "type"> = {}
): string {
  if (typeof Intl === "undefined" || typeof Intl.DisplayNames !== "function") {
    throw new Error("Intl.DisplayNames is not available in this runtime");
  }
  const displayNames = new Intl.DisplayNames([locale], { ...options, type });
  return displayNames.of(value) || value;
}
