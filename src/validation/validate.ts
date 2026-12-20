export type ValidationIssueType = "missing" | "unused" | "empty" | "placeholder";

export interface ValidationIssue {
  type: ValidationIssueType;
  key: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  summary: {
    missing: number;
    unused: number;
    empty: number;
    placeholder: number;
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function flatten(value: unknown, prefix = "", output: Record<string, unknown> = {}): Record<string, unknown> {
  if (isObject(value)) {
    Object.keys(value).forEach((key) => {
      const next = prefix ? prefix + "." + key : key;
      flatten(value[key], next, output);
    });
  } else {
    output[prefix] = value;
  }
  return output;
}

function placeholders(value: string): string[] {
  return (value.match(/\{[^{}]+\}/g) || []).sort();
}

/** Compare a source locale with a target locale and report translation gaps. */
export function validateTranslations(source: unknown, target: unknown): ValidationResult {
  const sourceKeys = flatten(source);
  const targetKeys = flatten(target);
  const issues: ValidationIssue[] = [];
  const summary = { missing: 0, unused: 0, empty: 0, placeholder: 0 };

  Object.keys(sourceKeys).forEach((key) => {
    if (!(key in targetKeys)) {
      issues.push({ type: "missing", key, message: "Missing translation: " + key });
      summary.missing += 1;
      return;
    }
    const value = targetKeys[key];
    if (typeof value === "string" && value.trim() === "") {
      issues.push({ type: "empty", key, message: "Empty translation: " + key });
      summary.empty += 1;
    }
    if (typeof sourceKeys[key] === "string" && typeof value === "string") {
      const expected = placeholders(sourceKeys[key] as string);
      const actual = placeholders(value);
      if (expected.join("|") !== actual.join("|")) {
        issues.push({ type: "placeholder", key, message: "Placeholder mismatch: " + key });
        summary.placeholder += 1;
      }
    }
  });

  Object.keys(targetKeys).forEach((key) => {
    if (!(key in sourceKeys)) {
      issues.push({ type: "unused", key, message: "Unused translation key: " + key });
      summary.unused += 1;
    }
  });

  return {
    valid: issues.length === 0,
    issues,
    summary,
  };
}
