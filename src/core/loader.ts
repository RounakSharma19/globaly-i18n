/**
 * Load one locale/namespace resource.
 *
 * Resource caching is owned by each I18n instance. Keeping a module-global
 * cache here can leak stale translations between independent instances and
 * concurrent SSR requests that happen to use the same locale and namespace.
 */
export async function loadLanguage(
  lang: string,
  loader: any,
  namespace?: string,
) {
  return loader(lang, namespace);
}
