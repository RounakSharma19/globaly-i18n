import type { Translation } from "../types";

export interface PluginLoadContext {
  locale: string;
  namespace?: string;
}

export type PluginNext = () => Promise<Translation>;

/**
 * A plugin can intercept translation resource loading and optionally delegate
 * to the next plugin or the configured loader.
 */
export interface I18nPlugin {
  name: string;
  load?: (
    context: PluginLoadContext,
    next: PluginNext
  ) => Promise<Translation>;
}
