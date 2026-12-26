"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";
import { I18n } from "../core/i18n";
import type { Translation } from "../types";
import { I18nProvider } from "../react/provider";

export interface NextI18nProviderProps {
  defaultLang: string;
  initialLanguage: string;
  resources: Record<string, Record<string, Translation>>;
  namespaces?: string[];
  fallbackLang?: string | string[];
  children: ReactNode;
}

/**
 * Client boundary for Next.js. Pass only JSON-serializable resources and
 * locale values from a Server Component; never pass a server I18n instance.
 */
export function NextI18nProvider({
  defaultLang,
  initialLanguage,
  resources,
  namespaces,
  fallbackLang,
  children,
}: NextI18nProviderProps) {
  const i18n = useMemo(
    () =>
      new I18n({
        defaultLang,
        initialLanguage,
        resources,
        namespaces,
        fallbackLang,
        loader: async (locale, namespace) =>
          resources[locale]?.[namespace || "default"] || {},
      }),
    [defaultLang, initialLanguage, resources, namespaces, fallbackLang]
  );

  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}

export { useTranslation } from "../react/useTranslation";
