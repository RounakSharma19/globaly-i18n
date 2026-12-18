# globaly-i18n Engineering Roadmap

This roadmap prioritizes production reliability while preserving the existing public API wherever practical. Work is organized into independently reviewable releases. A release is not complete until its tests, documentation, package build, and compatibility checks pass.

## Product principles

1. Backward compatibility first: existing imports, createI18n, t, setLanguage, getLanguage, loadNamespace, React integration, and Express middleware remain supported.
2. Framework-neutral core: framework adapters depend on the core, not the other way around.
3. Request isolation: server requests must never mutate a process-wide active locale.
4. Predictable resources: fallback, caching, loading, and missing-key behavior must be deterministic.
5. Verified claims: README feature claims must match shipped and tested behavior.

## Release 1 — Foundation reliability (current phase)

### Scope
- Initialize the instance with the detected locale, not unconditionally with the configured default.
- Load fallback resources during initialization.
- Separate resource loading from changing the active locale.
- Add a language-bound translator for request-scoped server usage.
- Make Express middleware bind req.t to the current request locale without calling setLanguage on a shared instance.
- Cache untranslated message templates; resolve plural categories per call.
- Treat empty-string translations as valid values.
- Coalesce concurrent resource loads for the same locale.
- Add a debug option to the public configuration type.
- Add external-store subscriptions and React `useSyncExternalStore` integration.
- Add injectable language detection, storage adapters, request detection context, and deterministic initial locale support.
- Harden translation CLI with provider abstraction, retry/backoff, throttling, placeholder validation, nested JSON preservation, and dry-run mode.
- Publish a dedicated React subpath and clarify actual framework adapter support.

### Acceptance criteria
- Two concurrent Express requests can translate in different locales without affecting each other.
- i18n.getLanguage() remains unchanged after request middleware handles another locale.
- Fallback translations work even when the fallback locale was not the active locale at initialization.
- Calls for different plural counts return the correct form regardless of call order.
- Empty-string translations are not reported as missing.
- Existing API signatures continue to work.
- Unit tests and the package build pass.

### Follow-up hardening
- Validate requested locales against an optional supported-locale allowlist.
- Add tests for failed loaders, concurrent loads, namespace loading, browser storage failures, and language detection precedence.
- Define whether unknown locales should fall back or reject; document the selected behavior.

## Release 2 — Test and package quality
- Add CI for supported Node.js versions and TypeScript compilation.
- Test ESM and CommonJS package entry points.
- Audit package exports and ensure React is an optional peer integration rather than an unconditional core dependency.
- Add React 18/19 compatibility tests and server-rendering tests.
- Add browser-like tests for language persistence and detection.
- Add coverage reporting and a regression test matrix.
- Remove generated tarballs and other build artifacts from source control; publish only intended package files.

## Release 3 — Runtime localization capabilities
- Add ICU-compatible message formatting behind a clearly documented API.
- Add locale-aware date, time, number, currency, and unit formatting using JavaScript Intl APIs.
- Improve BCP 47 locale normalization and regional fallback behavior.
- Add RTL metadata/helpers without coupling the core to a UI framework.

## Release 4 — CLI quality and localization workflow
- Add a project configuration file and an init command.
- Add check, unused, sync, validate, and report commands.
- Preserve comments where supported by the chosen file format.
- Add deterministic output and provider-specific quality checks.
- Never overwrite approved translations without explicit opt-in.
- Support machine-readable reports.

## Release 5 — Framework adapters
- Next.js App Router and Pages Router integration, including SSR and hydration guidance.
- NestJS request-scoped provider/module.
- Vue and Svelte adapters after adapter contracts stabilize.
- Keep framework packages as separate entry points or optional subpaths.

## Release 6 — AI-assisted translation
- Provider interface with OpenAI, Gemini, and DeepL adapters.
- Glossary and translation-memory support.
- Placeholder and ICU syntax preservation.
- Human review and explicit approval before writing translations.
- Provider credentials remain server-side and are never bundled into browser code.

## Release 7 — Remote resources and ecosystem
- Remote resource loaders, CDN-friendly versioning, and cache-control support.
- Translation resource change events and invalidation.
- Optional hosted management product only after the runtime and CLI APIs stabilize.

## Delivery rules
- Every behavior change gets regression tests.
- Every public API addition gets documentation and a usage example.
- Avoid major-version changes unless compatibility cannot reasonably be maintained.
- Use draft pull requests for review; do not publish an npm release automatically from feature branches.
