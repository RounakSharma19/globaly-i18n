import {
  LanguageDetectionContext,
  LanguageStorage,
} from "../types";

const STORAGE_KEY = "globaly-i18n-language";

function getBrowserStorage(): LanguageStorage | undefined {
  if (typeof window === "undefined") return undefined;

  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function detectLanguage(
  context: LanguageDetectionContext = {}
): string | null {
  const request = context.request;

  // Explicit request locale has highest priority on the server.
  const queryLang = request?.query?.lang;
  if (typeof queryLang === "string" && queryLang.trim()) return queryLang;

  const cookieLang = request?.cookies?.lang;
  if (typeof cookieLang === "string" && cookieLang.trim()) return cookieLang;

  const headers = request?.headers || {};
  const acceptLanguageValue =
    headers["accept-language"] || headers["Accept-Language"];
  const acceptLanguage = Array.isArray(acceptLanguageValue)
    ? acceptLanguageValue[0]
    : acceptLanguageValue;
  if (typeof acceptLanguage === "string" && acceptLanguage.trim()) {
    const preferred = acceptLanguage
      .split(",")
      .map((part) => {
        const [tag, ...params] = part.trim().split(";");
        const q = params.find((param) => param.trim().startsWith("q="));
        return { tag, quality: q ? Number(q.trim().slice(2)) : 1 };
      })
      .filter((item) => item.tag && item.quality > 0)
      .sort((a, b) => b.quality - a.quality)[0];
    if (preferred) return preferred.tag.split("-")[0];
  }

  const storage = context.storage || getBrowserStorage();
  if (storage) {
    try {
      const stored = storage.getItem(STORAGE_KEY);
      if (stored) return stored;
    } catch {
      // Storage may be disabled by browser policy or privacy settings.
    }
  }

  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language.split("-")[0];
  }

  return null;
}
