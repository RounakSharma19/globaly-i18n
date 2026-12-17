import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { I18n } from "../core/i18n";

type Translator = (key: any, vars?: any) => any;

interface I18nContextValue {
  t: Translator;
  language: string;
  setLanguage: (lang: string) => Promise<void>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  i18n: I18n<any>;
  children: React.ReactNode;
}

export function I18nProvider({ i18n, children }: I18nProviderProps) {
  const language = useSyncExternalStore(
    i18n.subscribe,
    i18n.getSnapshot,
    i18n.getServerSnapshot
  );

  const setLanguage = useCallback(
    (lang: string) => i18n.setLanguage(lang),
    [i18n]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      t: i18n.getTranslator(language),
      setLanguage,
    }),
    [i18n, language, setLanguage]
  );

  return (
    <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used inside I18nProvider");
  }
  return context;
}
