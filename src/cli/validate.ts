#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { validateTranslations } from "../validation/validate";

function usage(): never {
  console.error("Usage: globaly-i18n-check --source <locale> [--locales <directory>]");
  process.exit(1);
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function main(): void {
  const args = process.argv.slice(2);
  const value = (flag: string, fallback?: string) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : fallback;
  };
  const sourceLocale = value("--source");
  const localesDir = path.resolve(process.cwd(), value("--locales", "locales") as string);
  if (!sourceLocale) usage();

  const sourceDir = path.join(localesDir, sourceLocale);
  if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) {
    throw new Error("Source locale directory not found: " + sourceDir);
  }

  const files = fs.readdirSync(sourceDir).filter((file) => file.endsWith(".json"));
  let failed = false;
  for (const file of files) {
    const sourcePath = path.join(sourceDir, file);
    const source = readJson(sourcePath);
    const locales = fs.readdirSync(localesDir).filter((name) =>
      name !== sourceLocale && fs.statSync(path.join(localesDir, name)).isDirectory()
    );

    for (const locale of locales) {
      const targetPath = path.join(localesDir, locale, file);
      if (!fs.existsSync(targetPath)) {
        console.error("[" + locale + "] Missing file: " + file);
        failed = true;
        continue;
      }
      const result = validateTranslations(source, readJson(targetPath));
      result.issues.forEach((issue) => {
        console.error("[" + locale + "/" + file + "] " + issue.message);
      });
      console.log("[" + locale + "/" + file + "] " +
        (result.valid ? "OK" : "FAILED") + " — " +
        result.summary.missing + " missing, " + result.summary.unused +
        " unused, " + result.summary.empty + " empty, " +
        result.summary.placeholder + " placeholder mismatches");
      if (!result.valid) failed = true;
    }
  }

  if (failed) process.exitCode = 1;
  else console.log("Translation validation passed.");
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
