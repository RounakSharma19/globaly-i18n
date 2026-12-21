export type MessageValue = string | number | Date | ((children: MessagePart[]) => unknown);
export type MessageValues = Record<string, MessageValue>;
export type MessagePart = string | unknown;

function splitTopLevel(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] === "{") depth++;
    else if (input[i] === "}") depth--;
    else if (input[i] === "," && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(input.slice(start).trim());
  return parts;
}

function matchingBrace(input: string, start: number): number {
  let depth = 0;
  for (let i = start; i < input.length; i++) {
    if (input[i] === "{") depth++;
    else if (input[i] === "}" && --depth === 0) return i;
  }
  throw new SyntaxError("Unclosed ICU message argument");
}

function parseOptions(input: string): Map<string, string> {
  const result = new Map<string, string>();
  let i = 0;
  while (i < input.length) {
    while (/\s|,/u.test(input[i] || "")) i++;
    if (input.slice(i).startsWith("offset:")) {
      while (i < input.length && !/\s/u.test(input[i])) i++;
      continue;
    }
    if (i >= input.length) break;
    const start = i;
    while (i < input.length && !/\s|\{/u.test(input[i])) i++;
    const key = input.slice(start, i);
    while (/\s/u.test(input[i] || "")) i++;
    if (input[i] !== "{") throw new SyntaxError("Expected a braced ICU option for " + key);
    const end = matchingBrace(input, i);
    result.set(key, input.slice(i + 1, end));
    i = end + 1;
  }
  return result;
}

function formatNumber(value: number, locale: string, style?: string): string {
  const options: Intl.NumberFormatOptions = {};
  if (style === "integer") { options.maximumFractionDigits = 0; }
  else if (style === "percent") { options.style = "percent"; }
  else if (style && style.startsWith("currency/")) {
    options.style = "currency";
    options.currency = style.slice("currency/".length).split("/")[0].toUpperCase();
  }
  return new Intl.NumberFormat(locale, options).format(value);
}

function formatDate(value: Date | number | string, locale: string, kind: "date" | "time", style?: string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError("Invalid date value in ICU message");
  const presets: Record<string, Intl.DateTimeFormatOptions> = {
    short: kind === "date" ? { dateStyle: "short" } : { timeStyle: "short" },
    medium: kind === "date" ? { dateStyle: "medium" } : { timeStyle: "medium" },
    long: kind === "date" ? { dateStyle: "long" } : { timeStyle: "long" },
    full: kind === "date" ? { dateStyle: "full" } : { timeStyle: "full" },
  };
  return new Intl.DateTimeFormat(locale, presets[style || "medium"]).format(date);
}

function render(input: string, values: MessageValues, locale: string, pluralValue?: number): MessagePart[] {
  const output: MessagePart[] = [];
  let text = "";
  const flush = () => { if (text) { output.push(text); text = ""; } };

  for (let i = 0; i < input.length;) {
    if (input[i] === "'") {
      if (input[i + 1] === "'") {
        text += "'";
        i += 2;
        continue;
      }

      // In ICU apostrophe-friendly mode, quote syntax characters until
      // the matching apostrophe so braces and tags remain literal text.
      if (input[i + 1] === "{" || input[i + 1] === "}" || input[i + 1] === "<") {
        i++;
        while (i < input.length) {
          if (input[i] === "'") {
            if (input[i + 1] === "'") {
              text += "'";
              i += 2;
              continue;
            }
            i++;
            break;
          }
          text += input[i++];
        }
        continue;
      }

      // An apostrophe before ordinary text is literal in ICU's default mode.
      text += "'";
      i++;
      continue;
    }

    if (input[i] === "<") {
      const open = input.slice(i).match(/^<([A-Za-z][\w.-]*)>/);
      if (open) {
        const closeToken = "</" + open[1] + ">";
        const close = input.indexOf(closeToken, i + open[0].length);
        if (close >= 0) {
          flush();
          const children = render(input.slice(i + open[0].length, close), values, locale, pluralValue);
          const tagValue = values[open[1]];
          output.push(typeof tagValue === "function" ? (tagValue as (children: MessagePart[]) => unknown)(children) : children);
          i = close + closeToken.length;
          continue;
        }
      }
    }

    if (input[i] !== "{") { text += input[i++]; continue; }
    flush();
    const end = matchingBrace(input, i);
    const body = input.slice(i + 1, end);
    const parts = splitTopLevel(body);
    const name = parts[0];
    const value = values[name];
    if (parts.length === 1) {
      if (value === undefined) throw new Error("Missing ICU value: " + name);
      output.push(value instanceof Date ? value.toISOString() : String(value));
    } else {
      const kind = parts[1];
      const style = parts[2];
      if (kind === "select") {
        const options = parseOptions(style || "");
        const selected = options.get(String(value)) ?? options.get("other");
        if (selected === undefined) throw new SyntaxError("ICU select requires an other option");
        output.push(...render(selected, values, locale, pluralValue));
      } else if (kind === "plural" || kind === "selectordinal") {
        const options = parseOptions(style || "");
        const source = Number(value);
        if (!Number.isFinite(source)) throw new TypeError("ICU plural value must be numeric: " + name);
        const offsetMatch = style?.match(/^\s*offset:(\d+)/);
        const offset = offsetMatch ? Number(offsetMatch[1]) : 0;
        const exact = options.get("=" + source);
        const category = new Intl.PluralRules(locale, { type: kind === "selectordinal" ? "ordinal" : "cardinal" }).select(source - offset);
        const selected = exact ?? options.get(category) ?? options.get("other");
        if (selected === undefined) throw new SyntaxError("ICU plural requires an other option");
        output.push(...render(selected.replace(/#/g, formatNumber(source - offset, locale)), values, locale, source - offset));
      } else if (kind === "number") {
        output.push(formatNumber(Number(value), locale, style));
      } else if (kind === "date" || kind === "time") {
        if (!(value instanceof Date) && typeof value !== "number" && typeof value !== "string") {
          throw new TypeError("ICU " + kind + " value must be a Date, timestamp, or date string");
        }
        output.push(formatDate(value, locale, kind, style));
      } else {
        throw new SyntaxError("Unsupported ICU argument type: " + kind);
      }
    }
    i = end + 1;
  }
  flush();
  return output;
}

/** Format ICU MessageFormat arguments and rich-text tags using Intl locale rules. */
export function formatMessage(
  message: string,
  values: MessageValues = {},
  locale = "en"
): string | MessagePart[] {
  const parts = render(message, values, locale);
  return parts.every((part) => typeof part === "string") ? parts.join("") : parts;
}
