/** Locale-aware formatting helpers backed by the platform Intl APIs. */
export type DateInput = Date | number | string;
function toDate(value: DateInput): Date {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date value");
  return date;
}
export function formatDate(value: DateInput, locale = "en", options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(toDate(value));
}
export function formatTime(value: DateInput, locale = "en", options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(locale, { timeStyle: "short", ...options }).format(toDate(value));
}
export function formatDateTime(value: DateInput, locale = "en", options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", ...options }).format(toDate(value));
}
export function formatNumber(value: number, locale = "en", options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(locale, options).format(value);
}
export function formatCurrency(value: number, currency: string, locale = "en", options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, ...options }).format(value);
}
export function formatPercent(value: number, locale = "en", options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(locale, { style: "percent", ...options }).format(value);
}
export function formatUnit(value: number, unit: Intl.NumberFormatOptions["unit"], locale = "en", options: Intl.NumberFormatOptions = {}): string {
  if (!unit) throw new TypeError("A valid Intl unit is required");
  return new Intl.NumberFormat(locale, { style: "unit", unit, ...options }).format(value);
}
export function formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit, locale = "en", options: Intl.RelativeTimeFormatOptions = {}): string {
  return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
}
export function formatList(values: Iterable<string>, locale = "en", options: Intl.ListFormatOptions = {}): string {
  return new Intl.ListFormat(locale, options).format(Array.from(values));
}
export function formatDisplayName(value: string, type: Intl.DisplayNamesOptions["type"], locale = "en", options: Omit<Intl.DisplayNamesOptions, "type"> = {}): string | undefined {
  return new Intl.DisplayNames(locale, { ...options, type }).of(value);
}
export function compareLocaleStrings(a: string, b: string, locale = "en", options: Intl.CollatorOptions = {}): number {
  return new Intl.Collator(locale, options).compare(a, b);
}
