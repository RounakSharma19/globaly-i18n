export type LocaleMessages = Record<string, string>;
export interface ValidationIssue { type: "missing" | "unused" | "empty" | "placeholder"; locale: string; key: string; message: string; }
function placeholders(value: string): string[] { return [...value.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]).sort(); }
/** Compare flattened source/target namespace maps and return actionable localization issues. */
export function validateTranslationMaps(source: Record<string, LocaleMessages>, target: Record<string, Record<string, LocaleMessages>>, locale: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const [file, sourceKeys] of Object.entries(source)) {
    const targetKeys = target[file] ?? {};
    for (const [key, value] of Object.entries(sourceKeys)) {
      const qualified = `${file}:${key}`;
      if (!(key in targetKeys)) issues.push({ type: "missing", locale, key: qualified, message: "Missing translation key" });
      else if (!targetKeys[key].trim()) issues.push({ type: "empty", locale, key: qualified, message: "Translation is empty" });
      else if (JSON.stringify(placeholders(value)) !== JSON.stringify(placeholders(targetKeys[key]))) issues.push({ type: "placeholder", locale, key: qualified, message: "Placeholder mismatch" });
    }
    for (const key of Object.keys(targetKeys)) if (!(key in sourceKeys)) issues.push({ type: "unused", locale, key: `${file}:${key}`, message: "Key does not exist in source locale" });
  }
  return issues;
}
