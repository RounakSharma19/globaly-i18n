# globaly-i18n

Lightweight **internationalization (i18n) and translation library for JavaScript and TypeScript** with support for **namespaces, lazy loading, caching, middleware, language detection, CLI tools, and type-safe translations**.

Designed for JavaScript and TypeScript applications. The core runtime is framework-agnostic, with dedicated **React** and **Express** integrations. Other frameworks can use the core API, but do not have dedicated adapters in this release.

![npm version](https://img.shields.io/npm/v/globaly-i18n)
![weekly downloads](https://img.shields.io/npm/dw/globaly-i18n)
![total downloads](https://img.shields.io/npm/dt/globaly-i18n)
![bundle size](https://img.shields.io/bundlephobia/minzip/globaly-i18n)
![license](https://img.shields.io/npm/l/globaly-i18n)
![typescript](https://img.shields.io/badge/typescript-supported-blue)

---

# ✨ Features

* 🌍 Dynamic language loading
* 🗂 Namespace-based translations
* 🔑 Nested translation keys
* 🔢 Pluralization support
* 🔄 Variable interpolation
* 🔁 Fallback language support
* 🌐 Language switching
* 🧠 Language detection (browser / headers / query / localStorage)
* 💾 Language persistence
* ⚡ Translation caching for performance
* 📦 Lazy namespace loading
* ⚛ React hook support
* 🧩 Express request-scoped middleware support
* 🧠 TypeScript autocomplete for translation keys
* 🛠 CLI translation key extraction
* 🌐 CLI translation generator
* ⚡ Lightweight and fast
* 🖥 Framework-agnostic core with React and Express integrations

---

# 📦 Installation

Install using npm:

```bash
npm install globaly-i18n
```

Using yarn:

```bash
yarn add globaly-i18n
```

Using pnpm:

```bash
pnpm add globaly-i18n
```

---

# 🚀 Quick Start

```javascript
import { createI18n } from "globaly-i18n";

const i18n = await createI18n({
  defaultLang: "en",
  namespaces: ["common"],
  loader: (lang, ns) =>
    import(`./locales/${lang}/${ns}.json`).then((m) => m.default),
});

console.log(i18n.t("common:home.title", { name: "Rounak" }));
```

Output

```
Welcome Rounak
```

---

# 📁 Translation File Structure

Using namespaces allows you to organize translations by module.

```
locales
 ├ en
 │   ├ common.json
 │   └ auth.json
 │
 └ de
     ├ common.json
     └ auth.json
```

---

# 📄 Example Translation File

### locales/en/common.json

```json
{
  "home": {
    "title": "Welcome {name}"
  },
  "cart": {
    "items": {
      "one": "You have {count} item",
      "other": "You have {count} items"
    }
  }
}
```

---

# 🌐 Switching Languages

```javascript
await i18n.setLanguage("de");

console.log(i18n.t("common:home.title", { name: "Rounak" }));
```

Output

```
Willkommen Rounak
```

---

# 🔢 Pluralization

```javascript
i18n.t("common:cart.items", { count: 5 });
```

Output

```
You have 5 items
```

---

# 🔄 Variable Interpolation

```javascript
i18n.t("common:home.title", {
  name: "Rounak"
});
```

Output

```
Welcome Rounak
```

---

# 📦 Lazy Namespace Loading

For large applications you can load namespaces only when needed.

```javascript
await i18n.loadNamespace("dashboard");

console.log(i18n.t("dashboard:stats.users"));
```

This keeps the initial bundle small and improves performance.

---

# ⚡ Translation Caching

`globaly-i18n` automatically caches translations internally.

Repeated calls like:

```javascript
i18n.t("common:home.title");
```

are served from cache for better performance.

---

# 💾 Language Persistence

Selected language is automatically saved to **localStorage**.

```javascript
await i18n.setLanguage("de");
```

After page reload, the language remains active.

---

# 🧠 Language Detection

Languages can be detected automatically from:

* Browser settings
* HTTP `Accept-Language` header
* Query parameters (`?lang=de`)
* localStorage

Example

```javascript
const i18n = await createI18n({
  defaultLang: "en",
  detectLanguage: true,
  namespaces: ["common"],
  loader: (lang, ns) =>
    import(`./locales/${lang}/${ns}.json`).then((m) => m.default)
});
```

---

# ⚛ React Integration

Wrap your application with the provider.

```javascript
import { I18nProvider } from "globaly-i18n/react";

<I18nProvider i18n={i18n}>
  <App />
</I18nProvider>
```

Use translations inside components.

```javascript
import { useTranslation } from "globaly-i18n/react";

function Home() {
  const { t, setLanguage } = useTranslation();

  return (
    <>
      <h1>{t("common:home.title")}</h1>
      <button onClick={() => setLanguage("de")}>
        Switch Language
      </button>
    </>
  );
}
```

---

# 🧩 Middleware (Express / NestJS)

```javascript
import express from "express";
import { createI18n, i18nMiddleware } from "globaly-i18n";

const app = express();

const i18n = await createI18n({
  defaultLang: "en",
  namespaces: ["common"],
  loader: (lang, ns) =>
    import(`./locales/${lang}/${ns}.json`).then((m) => m.default)
});

app.use(i18nMiddleware(i18n));

app.get("/", (req, res) => {
  res.send(req.t("common:home.title"));
});

app.listen(3000);
```

---

# 🛠 CLI Translation Key Extraction

Scan your project and extract translation keys.

Example source code

```javascript
t("common:home.title");
t("auth:login.button");
```

Run

```bash
npx globaly-i18n-extract src
```

---

# 🌐 CLI Translation Generator

Generate missing translated strings while preserving existing translations and nested JSON values. The default provider is MyMemory; requests are throttled and retried on failure. Use `--dry-run` to preview without writing files.

```bash
npx globaly-i18n-translate --from en --to de,fr,es --root locales --dry-run
```

Example output

```
locales
 ├ en
 ├ de
 ├ fr
 └ es
```

---

# 🧠 TypeScript Support

`globaly-i18n` provides **type-safe translation keys**.

```ts
i18n.t("common:home.title"); // valid
i18n.t("common:home.titel"); // TypeScript error
```

---

# 📚 API

## createI18n(options)

Creates a new i18n instance.

| Option         | Type     | Description                        |
| -------------- | -------- | ---------------------------------- |
| defaultLang    | string   | Default language                   |
| fallbackLang   | string   | Fallback language                  |
| namespaces     | string[] | Translation namespaces             |
| detectLanguage | boolean  | Enable language detection          |
| loader         | function | Function used to load translations |

---

## t(key, options)

```javascript
i18n.t("common:home.title", { name: "Rounak" });
```

---

## setLanguage(lang)

```javascript
await i18n.setLanguage("de");
```

---

## getLanguage()

```javascript
i18n.getLanguage();
```

---

## loadNamespace(namespace)

```javascript
await i18n.loadNamespace("dashboard");
```

---

# 📚 Examples

### Node.js Example

```javascript
import { createI18n } from "globaly-i18n";

const i18n = await createI18n({
  defaultLang: "en",
  namespaces: ["common"],
  loader: (lang, ns) =>
    import(`./locales/${lang}/${ns}.json`).then((m) => m.default)
});

console.log(i18n.t("common:home.title"));
```

### React Example

```javascript
import { useTranslation } from "globaly-i18n/react";

function Example() {
  const { t } = useTranslation();

  return <h1>{t("common:home.title")}</h1>;
}
```

### Express Example

```javascript
app.get("/", (req, res) => {
  res.send(req.t("common:home.title"));
});
```

---
---

# ⚖ Comparison with Other i18n Libraries

| Feature                     | globaly-i18n | i18next        | react-intl |
| --------------------------- | ------------ | -------------- | ---------- |
| Lightweight                 | ✅            | ❌              | ❌          |
| TypeScript Key Autocomplete | ✅            | ⚠ Partial      | ❌          |
| Namespace Support           | ✅            | ✅              | ❌          |
| Lazy Namespace Loading      | ✅            | ⚠ Plugin       | ❌          |
| Built-in Caching            | ✅            | ❌              | ❌          |
| Language Detection          | ✅            | ⚠ Plugin       | ❌          |
| CLI Key Extraction          | ✅            | ❌              | ❌          |
| CLI Auto Translation        | ✅            | ❌              | ❌          |
| React Integration           | ✅            | ✅              | ✅          |
| Express / Node Middleware   | ✅            | ⚠ Plugin       | ❌          |
| Framework Agnostic          | ✅            | ⚠ Mostly React | ❌          |

### Why use **globaly-i18n**?

Many i18n libraries are:

* heavy
* complex
* tightly coupled to specific frameworks

**globaly-i18n** focuses on:

* ⚡ lightweight architecture
* 🧩 framework-agnostic design
* 🧠 TypeScript developer experience
* 🚀 simple integration
* 🔧 flexible usage for both frontend and backend

---

# 🧪 Testing

Run tests using

```bash
npm test
```

The project uses **Vitest**.

---

# 🔑 Keywords

internationalization • i18n • localization • translation • javascript • typescript • nodejs • express • nestjs • react i18n • nextjs i18n • multilingual • language detection • translation library • frontend i18n • backend i18n

---

# 📄 License

MIT License

---

# ⭐ Support

If you find this library useful:

* ⭐ Star the repository
* 📦 Share it with other developers
* 🐛 Report issues or suggest improvements

---

# 🌐 Locale-aware Formatting

The formatting helpers use the built-in JavaScript `Intl` APIs, so output follows the locale conventions of the requested language and region.

## ICU Message Format

`formatMessage` supports named arguments, `select`, `plural`, and `selectordinal`, including nested message branches.

```ts
import { formatMessage } from "globaly-i18n";

formatMessage(
  "{count, plural, =0 {No messages} one {# message} other {# messages}}",
  { count: 3 },
  "en"
); // "3 messages"

formatMessage(
  "{gender, select, female {She} male {He} other {They}} joined.",
  { gender: "female" },
  "en"
); // "She joined."
```

Plural categories are selected with `Intl.PluralRules`. The message syntax supports the common ICU argument forms listed above; it is not a complete replacement for every ICU MessageFormat feature (for example, apostrophe-escaping rules and date/number argument styles).

## Date and time

```ts
import { formatDate, formatTime, formatDateTime } from "globaly-i18n";

formatDate(new Date(), "de-DE");
formatTime(new Date(), "en-GB", { timeZone: "Europe/Berlin" });
formatDateTime(new Date(), "en-US", { dateStyle: "full", timeZone: "UTC" });
```

## Numbers, currency, percentages and units

```ts
import { formatNumber, formatCurrency, formatPercent, formatUnit } from "globaly-i18n";

formatNumber(123456.78, "de-DE");
formatCurrency(19.99, "EUR", "de-DE");
formatPercent(0.25, "en-US");
formatUnit(5, "kilometer", "en-US", { unitDisplay: "short" });
```

API signatures:

- `formatNumber(value, locale?, options?)`
- `formatCurrency(value, currency, locale?, options?)`
- `formatPercent(value, locale?, options?)`
- `formatUnit(value, unit, locale?, options?)`
- `formatDate(value, locale?, options?)`
- `formatTime(value, locale?, options?)`
- `formatDateTime(value, locale?, options?)`

All formatting options are standard `Intl.DateTimeFormatOptions` or `Intl.NumberFormatOptions`. Unit identifiers must be supported by the runtime's `Intl.NumberFormat` implementation.



# v1.2 localization utilities

## Fallback chains

Configure `fallbackLang` as a string or ordered array. Regional locales automatically try their base language first. Example: `de-AT -> de -> en`.

## Translation validation

Run `npx globaly-i18n-check --root=locales --source=en` to detect missing keys, unused target keys, empty translations and placeholder mismatches. The command exits with status 1 when it finds issues.

## Additional Intl helpers

The package exports `formatRelativeTime`, `formatList`, `formatDisplayName` and `compareLocaleStrings`, in addition to the existing date, number, currency, percent and unit helpers.

## RTL support

Use `getLocaleDirection('ar-EG')`, `isRTL('he')`, or `i18n.getDirection()` to determine text direction. The library does not modify the DOM; use the result to set your document's `dir` attribute.

## Plugins

Pass plugins through `createI18n({ plugins: [...] })` or install them with `i18n.use(plugin)`. A plugin provides a unique `name` and an `install(api)` method. It can subscribe to locale changes and return a cleanup function. Call `i18n.destroy()` to dispose installed plugins.

## Optional AI translation adapter

`createOpenAICompatibleProvider({ apiKey, model, endpoint?, fetcher? })` creates a translator compatible with OpenAI Chat Completions APIs. It makes no request until `provider.translate(...)` is called. Keep API keys on a trusted server; do not expose secrets in browser bundles. Custom endpoints and fetch implementations allow compatible gateways and local services.

Note: `formatMessage` currently supports a useful subset of ICU MessageFormat, not the complete specification.
