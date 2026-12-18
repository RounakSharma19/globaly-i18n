/**
 * ICU MessageFormat subset parser supporting arguments, select, plural and selectordinal.
 * Uses Intl.PluralRules for locale-aware category selection.
 */
export type MessageValues = Record<string, string | number | Date | boolean | null | undefined>;

type OptionMap = Record<string, string>;

function matchingBrace(input: string, start: number): number {
  let depth = 0;
  for (let i = start; i < input.length; i++) {
    if (input[i] === "{") depth++;
    else if (input[i] === "}" && --depth === 0) return i;
  }
  throw new SyntaxError("Unclosed ICU message argument");
}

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

function parseOptions(input: string): OptionMap {
  const options: OptionMap = {};
  let i = 0;
  while (i < input.length) {
    while (/\s/.test(input[i] || "")) i++;
    const keyStart = i;
    while (i < input.length && !/[\s{]/.test(input[i])) i++;
    const key = input.slice(keyStart, i);
    while (/\s/.test(input[i] || "")) i++;
    if (!key || input[i] !== "{") throw new SyntaxError("Invalid ICU option near: " + input.slice(i));
    const end = matchingBrace(input, i);
    options[key] = input.slice(i + 1, end);
    i = end + 1;
  }
  return options;
}

function render(input: string, values: MessageValues, locale: string, pluralValue?: number): string {
  let output = "";
  for (let i = 0; i < input.length;) {
    if (input[i] === "{" ) {
      const end = matchingBrace(input, i);
      const parts = splitTopLevel(input.slice(i + 1, end));
      const name = parts[0];
      const value = values[name];
      if (parts.length === 1) {
        output += value == null ? "" : String(value);
      } else {
        const type = parts[1];
        const style = parts.slice(2).join(",");
        if (type === "select") {
          const options = parseOptions(style);
          const selected = options[String(value)] ?? options.other;
          if (selected === undefined) throw new SyntaxError('ICU select requires an "other" option');
          output += render(selected, values, locale, pluralValue);
        } else if (type === "plural" || type === "selectordinal") {
          const count = Number(value);
          if (!Number.isFinite(count)) throw new TypeError('ICU ' + type + ' value "' + name + '" must be numeric');
          const options = parseOptions(style.replace(/^\s*offset:\s*\d+\s*/, ""));
          const offsetMatch = style.match(/(?:^|\s)offset:\s*(\d+)/);
          const offset = offsetMatch ? Number(offsetMatch[1]) : 0;
          const exact = options["=" + count];
          const category = new Intl.PluralRules(locale, { type: type === "selectordinal" ? "ordinal" : "cardinal" }).select(count - offset);
          const selected = exact ?? options[category] ?? options.other;
          if (selected === undefined) throw new SyntaxError('ICU ' + type + ' requires an "other" option');
          output += render(selected, values, locale, count - offset);
        } else {
          throw new SyntaxError('Unsupported ICU argument type "' + type + '"');
        }
      }
      i = end + 1;
    } else {
      output += input[i] === "#" && pluralValue !== undefined
        ? new Intl.NumberFormat(locale).format(pluralValue)
        : input[i];
      i++;
    }
  }
  return output;
}

/** Format an ICU message with argument, select, plural and selectordinal expressions. */
export function formatMessage(message: string, values: MessageValues = {}, locale = "en"): string {
  return render(message, values, locale);
}
