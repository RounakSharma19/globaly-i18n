#!/usr/bin/env node

import fs from "fs";
import path from "path";
import axios from "axios";

export interface TranslationProvider {
  translate(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<string>;
}

class MyMemoryProvider implements TranslationProvider {
  async translate(text: string, sourceLanguage: string, targetLanguage: string) {
    const response = await axios.get(
      "https://api.mymemory.translated.net/get",
      {
        params: {
          q: text,
          langpair: `${sourceLanguage}|${targetLanguage}`,
        },
        timeout: 15000,
      }
    );

    if (
      response.data?.responseStatus !== undefined &&
      Number(response.data.responseStatus) !== 200
    ) {
      throw new Error(
        response.data?.responseDetails || "Translation provider rejected the request"
      );
    }
    const translated = response.data?.responseData?.translatedText;
    if (typeof translated !== "string" || !translated.trim()) {
      throw new Error("Translation provider returned an empty or invalid result");
    }
    return translated;
  }
}

const providers: Record<string, () => TranslationProvider> = {
  mymemory: () => new MyMemoryProvider(),
};

interface CliOptions {
  from: string;
  to: string[];
  provider: string;
  dryRun: boolean;
  retries: number;
  delayMs: number;
  root: string;
}

function readOptions(argv: string[]): CliOptions {
  const value = (flag: string, fallback?: string) => {
    const index = argv.indexOf(flag);
    return index >= 0 ? argv[index + 1] : fallback;
  };
  const from = value("--from");
  const to = value("--to");
  if (!from || !to) {
    throw new Error(
      "Usage: globaly-i18n-translate --from <sourceLang> --to <lang1,lang2> [--provider mymemory] [--retries 3] [--delay-ms 500] [--dry-run]"
    );
  }

  const targets = [...new Set(to.split(",").map((lang) => lang.trim()).filter(Boolean))];
  if (targets.length === 0) {
    throw new Error("--to must contain at least one target language");
  }

  const retries = Number(value("--retries", "3"));
  const delayMs = Number(value("--delay-ms", "500"));
  if (!Number.isInteger(retries) || retries < 0 || retries > 10) {
    throw new Error("--retries must be an integer between 0 and 10");
  }
  if (!Number.isFinite(delayMs) || delayMs < 0 || delayMs > 60000) {
    throw new Error("--delay-ms must be between 0 and 60000");
  }

  return {
    from,
    to: targets,
    provider: value("--provider", "mymemory")!,
    dryRun: argv.includes("--dry-run"),
    retries,
    delayMs,
    root: value("--root", "translations")!,
  };
}

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function collectPlaceholders(text: string): string[] {
  return text.match(/\{[^{}]+\}/g) || [];
}

async function translateWithRetry(
  provider: TranslationProvider,
  text: string,
  from: string,
  to: string,
  retries: number,
  delayMs: number
): Promise<string> {
  const placeholders = collectPlaceholders(text);
  const tokens = placeholders.map((_, index) => `__GLOBALY_I18N_TOKEN_${index}__`);
  let tokenIndex = 0;
  const protectedText = text.replace(/[{][^{}]+[}]/g, () => {
    const token = tokens[tokenIndex];
    tokenIndex += 1;
    return token;
  });

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const translated = await provider.translate(protectedText, from, to);
      let restored = translated;
      tokens.forEach((token, index) => {
        if (!restored.includes(token)) {
          throw new Error(`Provider removed interpolation token ${index}`);
        }
        restored = restored.replace(token, placeholders[index]);
      });
      return restored;
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await sleep(Math.max(delayMs, 250) * 2 ** attempt);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function translateMissing(
  source: unknown,
  existing: unknown,
  lang: string,
  options: CliOptions,
  provider: TranslationProvider
): Promise<unknown> {
  if (typeof source === "string") {
    if (typeof existing === "string") return existing;
    return translateWithRetry(
      provider,
      source,
      options.from,
      lang,
      options.retries,
      options.delayMs
    );
  }

  if (Array.isArray(source)) {
    const previous = Array.isArray(existing) ? existing : [];
    const result: unknown[] = [];
    for (let index = 0; index < source.length; index += 1) {
      if (options.delayMs && typeof source[index] === "string" && typeof previous[index] !== "string") {
        await sleep(options.delayMs);
      }
      result[index] = await translateMissing(
        source[index],
        previous[index],
        lang,
        options,
        provider
      );
    }
    return result;
  }

  if (isPlainObject(source)) {
    const previous = isPlainObject(existing) ? existing : {};
    const result: Record<string, unknown> = { ...previous };
    for (const [key, value] of Object.entries(source)) {
      if (options.delayMs && typeof value === "string" && typeof previous[key] !== "string") {
        await sleep(options.delayMs);
      }
      result[key] = await translateMissing(
        value,
        previous[key],
        lang,
        options,
        provider
      );
    }
    return result;
  }

  // Numbers, booleans, null, and other JSON values are not translatable.
  return source;
}

async function run() {
  let options: CliOptions;
  try {
    options = readOptions(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
    return;
  }

  const providerFactory = providers[options.provider.toLowerCase()];
  if (!providerFactory) {
    console.error(
      `Unknown provider "${options.provider}". Available providers: ${Object.keys(providers).join(", ")}`
    );
    process.exitCode = 1;
    return;
  }

  const base = path.resolve(process.cwd(), options.root, options.from);
  if (!fs.existsSync(base) || !fs.statSync(base).isDirectory()) {
    console.error(`Source language directory not found: ${base}`);
    process.exitCode = 1;
    return;
  }

  const files = fs.readdirSync(base).filter((file) => file.endsWith(".json"));
  const provider = providerFactory();

  for (const file of files) {
    const sourcePath = path.join(base, file);
    let sourceData: unknown;
    try {
      sourceData = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
    } catch (error) {
      console.error(`Invalid JSON in ${sourcePath}:`, error);
      process.exitCode = 1;
      continue;
    }

    if (!isPlainObject(sourceData) && !Array.isArray(sourceData)) {
      console.error(`Expected an object or array at the root of ${sourcePath}`);
      process.exitCode = 1;
      continue;
    }

    for (const lang of options.to) {
      const outDir = path.resolve(process.cwd(), options.root, lang);
      const targetPath = path.join(outDir, file);
      let existingData: unknown = {};
      if (fs.existsSync(targetPath)) {
        try {
          existingData = JSON.parse(fs.readFileSync(targetPath, "utf8"));
        } catch (error) {
          console.error(`Invalid existing JSON in ${targetPath}:`, error);
          process.exitCode = 1;
          continue;
        }
      }

      try {
        const translated = await translateMissing(
          sourceData,
          existingData,
          lang,
          options,
          provider
        );
        if (options.dryRun) {
          console.log(`[dry-run] Would update ${lang}/${file}`);
        } else {
          fs.mkdirSync(outDir, { recursive: true });
          fs.writeFileSync(targetPath, JSON.stringify(translated, null, 2) + "\n");
          console.log(`✓ ${lang}/${file}`);
        }
      } catch (error) {
        console.error(`Failed translating ${lang}/${file}:`, error);
        process.exitCode = 1;
      }
    }
  }

  console.log(options.dryRun ? "Dry run completed." : "Translation finished.");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
