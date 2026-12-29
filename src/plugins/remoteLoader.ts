import type { I18nPlugin, PluginLoadContext } from "./types";
import type { Translation } from "../types";

export interface RemoteLoaderOptions {
  /** Base URL that contains locale directories. */
  baseUrl: string;
  /** Optional request headers, for example an application API token. */
  headers?: HeadersInit;
  /** Injectable fetch implementation for tests and non-browser runtimes. */
  fetcher?: typeof fetch;
  /** Fall back to the next plugin or configured loader when the URL returns 404. */
  fallbackOnNotFound?: boolean;
  /** Override the default /{locale}/{namespace}.json URL convention. */
  getUrl?: (locale: string, namespace: string) => string;
}

/**
 * Create a plugin that loads JSON translation resources over HTTP.
 *
 * By default it requests {baseUrl}/{locale}/{namespace}.json. A 404 delegates
 * to the next loader by default; other HTTP and parsing failures are surfaced.
 */
export function createRemoteLoaderPlugin(options: RemoteLoaderOptions): I18nPlugin {
  if (!options.baseUrl || !options.baseUrl.trim()) {
    throw new TypeError("createRemoteLoaderPlugin requires a non-empty baseUrl");
  }

  const fetcher = options.fetcher || fetch;
  const baseUrl = options.baseUrl.replace(/\\/+$/, "");

  return {
    name: "remote-loader",
    async load(context: PluginLoadContext, next) {
      const namespace = context.namespace || "default";
      const url = options.getUrl
        ? options.getUrl(context.locale, namespace)
        : `${baseUrl}/${encodeURIComponent(context.locale)}/${encodeURIComponent(namespace)}.json`;

      const response = await fetcher(url, { method: "GET", headers: options.headers });

      if (response.status === 404 && options.fallbackOnNotFound !== false) {
        return next();
      }
      if (!response.ok) {
        throw new Error(
          `Remote translation request failed (${response.status} ${response.statusText}) for ${url}`
        );
      }

      const data: unknown = await response.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new TypeError(`Remote translation resource must be a JSON object: ${url}`);
      }
      return data as Translation;
    },
  };
}
