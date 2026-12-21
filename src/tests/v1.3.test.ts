import { describe, expect, it } from "vitest";
import {
  formatRelativeTime,
  formatRelativeDate,
  formatList,
  formatDisplayName,
  getLocaleDirection,
  isRTL,
} from "../index";

describe("v1.3.0 locale formatting", () => {
  it("formats relative time with the requested locale", () => {
    expect(formatRelativeTime(-1, "day", "en")).toBe("yesterday");
    expect(formatRelativeTime(2, "day", "en")).toBe("in 2 days");
  });

  it("formats relative dates with the nearest useful unit", () => {
    const base = new Date("2026-01-01T00:00:00.000Z");
    const target = new Date("2026-01-02T00:00:00.000Z");
    expect(formatRelativeDate(target, "en", base)).toBe("tomorrow");
  });

  it("formats lists according to locale options", () => {
    expect(formatList(["Tea", "Coffee", "Water"], "en")).toBe("Tea, Coffee, and Water");
    expect(formatList(["Tea", "Coffee"], "en", { type: "disjunction" })).toBe("Tea or Coffee");
  });

  it("resolves localized region and language display names", () => {
    expect(formatDisplayName("DE", "en", "region")).toBe("Germany");
    expect(formatDisplayName("fr", "en", "language")).toBe("French");
  });

  it("detects RTL languages and explicit writing scripts", () => {
    expect(getLocaleDirection("ar")).toBe("rtl");
    expect(isRTL("he-IL")).toBe(true);
    expect(getLocaleDirection("az-Latn")).toBe("ltr");
    expect(getLocaleDirection("az-Arab")).toBe("rtl");
  });
});
