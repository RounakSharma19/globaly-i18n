import { describe, expect, it } from "vitest";
import {
  formatCurrency, formatDate, formatDateTime, formatMessage, formatNumber,
  formatPercent, formatTime, formatUnit,
} from "../index";

describe("ICU MessageFormat", () => {
  it("interpolates named arguments", () => {
    expect(formatMessage("Hello {name}!", { name: "Rounak" })).toBe("Hello Rounak!");
  });

  it("supports select expressions and nested messages", () => {
    expect(formatMessage("{gender, select, female {She} male {He} other {They}} likes {item}.", { gender: "female", item: "tea" })).toBe("She likes tea.");
  });

  it("supports locale-aware plural categories and exact matches", () => {
    expect(formatMessage("{count, plural, =0 {No files} one {# file} other {# files}}", { count: 2 }, "en")).toBe("2 files");
    expect(formatMessage("{count, plural, one {# Datei} other {# Dateien}}", { count: 1 }, "de")).toBe("1 Datei");
  });

  it("supports ordinal plural expressions", () => {
    expect(formatMessage("{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}", { n: 2 }, "en")).toBe("2nd");
  });
});

describe("Intl formatting helpers", () => {
  it("formats dates and times using the requested locale", () => {
    const date = new Date("2026-04-15T13:05:00Z");
    expect(formatDate(date, "en-US")).toContain("2026");
    expect(formatTime(date, "en-US", { timeZone: "UTC" })).toContain("PM");
    expect(formatDateTime(date, "en-US", { timeZone: "UTC" })).toContain("2026");
  });

  it("formats numbers, currencies and percentages", () => {
    expect(formatNumber(1234.5, "de-DE")).toContain("1.234");
    expect(formatCurrency(12.5, "EUR", "de-DE")).toContain("€");
    expect(formatPercent(0.25, "en-US")).toBe("25%");
  });

  it("formats measurement units", () => {
    expect(formatUnit(5, "kilometer", "en-US", { unitDisplay: "long" })).toContain("kilometers");
    expect(formatUnit(20, "celsius", "en-US")).toContain("°C");
  });

  it("rejects invalid date values", () => {
    expect(() => formatDate("not-a-date")).toThrow(RangeError);
  });
});
