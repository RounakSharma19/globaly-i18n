import { describe, expect, it } from "vitest";
import { formatMessage } from "../formatting/icu";

describe("ICU MessageFormat", () => {
  it("formats named arguments and apostrophe escapes", () => {
    expect(formatMessage("Hello {name}", { name: "Ada" }, "en")).toBe("Hello Ada");
    expect(formatMessage("'{name}'", { name: "Ada" }, "en")).toBe("{name}");
  });

  it("supports select branches", () => {
    expect(formatMessage("{gender, select, female {She} male {He} other {They}}", { gender: "female" }, "en")).toBe("She");
  });

  it("supports plural, exact matches, offsets, and ordinal categories", () => {
    expect(formatMessage("{n, plural, =0 {Nobody} one {# item} other {# items}}", { n: 0 }, "en")).toBe("Nobody");
    expect(formatMessage("{n, plural, offset:1 =0 {Nobody} one {# guest} other {# guests}}", { n: 3 }, "en")).toBe("2 guests");
    expect(formatMessage("{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}", { n: 2 }, "en")).toBe("2nd");
  });

  it("formats number, date, and time arguments", () => {
    expect(formatMessage("{n, number, integer}", { n: 1234.5 }, "en")).toBe("1,235");
    expect(formatMessage("{n, number, percent}", { n: 0.5 }, "en")).toBe("50%");
    expect(formatMessage("{d, date, short}", { d: new Date("2026-01-02T00:00:00Z") }, "en")).toBe("1/2/26");
    expect(formatMessage("{d, time, short}", { d: new Date("2026-01-02T12:00:00Z") }, "en")).toContain("12");
  });

  it("supports nested rich-text tags through callbacks", () => {
    const strong = (children: unknown[]) => ({ tag: "strong", children });
    expect(formatMessage("Hello <strong>{name}</strong>", { name: "Ada", strong }, "en")).toEqual([
      "Hello ", { tag: "strong", children: ["Ada"] }
    ]);
  });

  it("supports nested select and plural expressions", () => {
    expect(formatMessage("{role, select, admin {{n, plural, one {# task} other {# tasks}}} other {No tasks}}", { role: "admin", n: 2 }, "en")).toBe("2 tasks");
  });
});
