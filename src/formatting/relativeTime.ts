/** Locale-aware relative time formatting. */
export function formatRelativeTime(
  value: number | Date,
  unit: Intl.RelativeTimeFormatUnit,
  locale: string,
  options: Intl.RelativeTimeFormatOptions = { numeric: "auto" }
): string {
  if (typeof Intl === "undefined" || typeof Intl.RelativeTimeFormat !== "function") {
    throw new Error("Intl.RelativeTimeFormat is not available in this runtime");
  }
  const formatter = new Intl.RelativeTimeFormat(locale, options);
  return formatter.format(value instanceof Date ? value.getTime() : value, unit);
}

/** Choose a natural unit and format a date relative to a reference date. */
export function formatRelativeDate(
  date: Date | number,
  locale: string,
  relativeTo: Date | number = new Date(),
  options: Intl.RelativeTimeFormatOptions = { numeric: "auto" }
): string {
  const target = date instanceof Date ? date.getTime() : date;
  const base = relativeTo instanceof Date ? relativeTo.getTime() : relativeTo;
  const seconds = Math.round((target - base) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
    ["second", 1],
  ];
  const selected = units.find(([, size]) => Math.abs(seconds) >= size) || units[units.length - 1];
  return formatRelativeTime(Math.round(seconds / selected[1]), selected[0], locale, options);
}
