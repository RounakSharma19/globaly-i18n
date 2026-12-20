#!/usr/bin/env node
import fs from "fs";
import path from "path";
import { validateTranslationMaps, LocaleMessages } from "../validation/validate";
function isObject(value: unknown): value is Record<string, unknown> { return !!value && typeof value === "object" && !Array.isArray(value); }
function flatten(value: unknown, prefix = "", output: LocaleMessages = {}): LocaleMessages {
  if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, output);
  } else if (typeof value === "string") output[prefix] = value;
  return output;
}
function readLocale(dir: string): Record<string, LocaleMessages> {
  const result: Record<string, LocaleMessages> = {};
  if (!fs.existsSync(dir)) throw new Error(`Locale directory not found: ${dir}`);
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    result[file] = flatten(JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")));
  }
  return result;
}
function run(): void {
  const args = process.argv.slice(2);
  const rootArg = args.find((arg) => arg.startsWith("--root="))?.slice(7) ?? args[0] ?? "locales";
  const source = args.find((arg) => arg.startsWith("--source="))?.slice(9) ?? "en";
  try {
    const root = path.resolve(rootArg);
    const sourceData = readLocale(path.join(root, source));
    const issues = fs.readdirSync(root).filter((name) => fs.statSync(path.join(root, name)).isDirectory() && name !== source)
      .flatMap((locale) => validateTranslationMaps(sourceData, readLocale(path.join(root, locale)), locale));
    if (!issues.length) { console.log("✓ All locale files are valid."); return; }
    for (const issue of issues) console.error(`[${issue.type}] ${issue.locale} ${issue.key}: ${issue.message}`);
    console.error(`Found ${issues.length} translation issue(s).`);
    process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
if (typeof process !== "undefined" && process.argv[1]?.includes("validate")) run();
