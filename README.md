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


# 🔎 Translation Validation (v1.2.0)

Check target locale files against a source locale for missing keys, unused keys,
empty strings, and interpolation placeholder mismatches.

```bash
npx globaly-i18n-check --source en --locales ./locales
```

The command compares matching JSON files in each locale directory and exits
with a non-zero status when validation issues are found.

## Fallback chains

Set one fallback locale or an ordered list. Regional parents are checked
automatically before configured fallbacks, and the default locale is always
last. Duplicate locales are removed.

```ts
const i18n = await createI18n({
  defaultLang: "en",
  fallbackLang: ["de", "fr"],
  loader,
});
```

For `de-AT`, lookup order is `de-AT`, `de`, configured fallbacks
(`de`, then `fr`), and finally `en`.


# 🌐 Locale Formatting and RTL (v1.3.0)

## Relative time
```ts
import { formatRelativeDate, formatRelativeTime } from "globaly-i18n";
formatRelativeTime(-1, "day", "en"); // "yesterday"
formatRelativeDate(new Date(Date.now() - 3600000), "de");
```

## List formatting
```ts
import { formatList } from "globaly-i18n";
formatList(["Tea", "Coffee", "Water"], "en");
formatList(["Tea", "Coffee"], "en", { type: "disjunction" });
```

## Display names
```ts
import { formatDisplayName } from "globaly-i18n";
formatDisplayName("DE", "en", "region"); // "Germany"
formatDisplayName("fr", "en", "language"); // "French"
```

## RTL direction
```ts
import { getLocaleDirection, isRTL } from "globaly-i18n";
getLocaleDirection("ar"); // "rtl"
isRTL("he-IL"); // true
```


# 🧩 ICU MessageFormat and Rich Text (v1.4.0)

Use `formatMessage` for named arguments, select/plural/selectordinal branches,
locale-aware number/date/time formatting, and rich-text tag callbacks.

```ts
import { formatMessage } from "globaly-i18n";

formatMessage("Hello {name}", { name: "Ada" }, "en");
formatMessage(
  "{count, plural, one {# message} other {# messages}}",
  { count: 3 },
  "en"
);
formatMessage(
  "You have <strong>{count}</strong> messages",
  { count: 3, strong: (children) => ({ type: "strong", children }) },
  "en"
);
```

Rich-text tags are mapped to callback values with the same tag name. Each
callback receives its formatted child parts and may return framework elements
or any other application value. When a message contains rich values, the
result is an array of text and rich parts; otherwise it is a string.

Supported ICU argument forms include simple arguments, number/date/time,
select, plural, and selectordinal, including nested branches and plural offsets.
Number/date/time formatting is delegated to the runtime's `Intl` APIs.


# ▲ Next.js Integration (v1.5.0)

The Next.js adapter provides a request-scoped server instance and a client
provider entry point. It works with the App Router and Pages Router without
importing Next.js runtime APIs into the library.

## App Router

Create the instance inside the request/render path using the locale resolved
by your route, middleware, or application logic. Do not store an instance in
module scope: each request must receive its own instance.

```tsx
// app/[locale]/layout.tsx
import { createNextI18n } from "globaly-i18n/next/server";
import { NextI18nProvider } from "globaly-i18n/next/client";
import { loadMessages } from "@/lib/messages";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const i18n = await createNextI18n(
    {
      defaultLang: "en",
      fallbackLang: "en",
      namespaces: ["common"],
      loader: loadMessages,
    },
    locale
  );

  return (
    <html lang={locale}>
      <body>
        <NextI18nProvider
          defaultLang="en"
          initialLanguage={locale}
          namespaces={["common"]}
          resources={i18n.getResources()}
        >
          {children}
        </NextI18nProvider>
      </body>
    </html>
  );
}
```

In a Server Component, use the instance's translator directly:

```tsx
const title = i18n.t("common:home.title");
```

In a Client Component, use the client provider:

```tsx
"use client";
import { useTranslation } from "globaly-i18n/next/client";

export function Greeting() {
  const { t, language, setLanguage } = useTranslation();
  return <button onClick={() => setLanguage("de")}>{t("common:greeting")} ({language})</button>;
}
```

## Pages Router

Call `createNextI18n(config, locale)` inside `getServerSideProps` for each
request. Pass the resulting instance or serialized messages to the page's
provider boundary. Avoid module-level mutable i18n instances in server code.

The explicit locale is used as the instance's initial language and server
snapshot, and its resources (including configured fallbacks) are loaded before
the instance is returned. Pass the JSON-serializable result of
`i18n.getResources()` to `NextI18nProvider`; do not pass the server-side
`I18n` instance across the Server/Client Component boundary. The helper does
not read cookies, headers, or Next.js request APIs automatically; pass the
locale resolved by your app.


# 🧩 Plugin System and Remote Translation Loading (v1.6.0)

Plugins can intercept translation resource loading in registration order. Each
plugin receives the locale and namespace plus a `next()` function that
delegates to the next plugin or the configured loader.

## Register a plugin

```ts
import { createI18n, type I18nPlugin } from "globaly-i18n";

const auditPlugin: I18nPlugin = {
  name: "audit",
  async load(context, next) {
    const resources = await next();
    console.info("Loaded translations", context.locale, context.namespace);
    return resources;
  },
};

const i18n = await createI18n({
  defaultLang: "en",
  namespaces: ["common"],
  loader: async (locale, namespace) => loadLocalMessages(locale, namespace),
  plugins: [auditPlugin],
});

// Plugins can also be registered on an existing instance.
i18n.use({
  name: "runtime-plugin",
  async load(_context, next) {
    return { ...(await next()), source: "plugin" };
  },
});
```

## Load translations from a remote JSON endpoint

`createRemoteLoaderPlugin` requests
`{baseUrl}/{locale}/{namespace}.json` by default. A remote 404 falls back to
the configured loader unless `fallbackOnNotFound` is set to `false`.
Other HTTP errors and invalid JSON resource shapes are reported to the caller.

```ts
import { createI18n, createRemoteLoaderPlugin } from "globaly-i18n";

const i18n = await createI18n({
  defaultLang: "en",
  namespaces: ["common", "account"],
  loader: async (locale, namespace) =>
    import(`./locales/${locale}/${namespace}.json`).then((module) => module.default),
  plugins: [
    createRemoteLoaderPlugin({
      baseUrl: "https://translations.example.com",
      headers: { "x-app-id": "web" },
    }),
  ],
});
```

You can inject a custom `fetcher` for tests or runtime-specific networking,
and use `getUrl(locale, namespace)` to override the endpoint convention.
