declare global {
  namespace Express {
    interface Request {
      language?: string;
      t?: (key: string, vars?: Record<string, unknown>) => any;
    }
  }
}

type ExpressRequest = {
  query?: Record<string, unknown>;
  cookies?: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
  language?: string;
  t?: (key: string, vars?: Record<string, unknown>) => any;
};

function normalizeLanguage(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  return value.trim().replace("_", "-").split("-")[0].toLowerCase();
}

/**
 * Express middleware that binds translation to the current request.
 * It never changes the shared i18n instance's active language.
 */
export function i18nMiddleware(i18n: any) {
  return async function (
    req: ExpressRequest,
    _res: unknown,
    next: (error?: unknown) => void
  ) {
    try {
      const acceptLanguage = req.headers["accept-language"];
      const headerValue = Array.isArray(acceptLanguage)
        ? acceptLanguage[0]
        : acceptLanguage;
      const headerLanguage = headerValue
        ?.split(",")
        .map((part) => part.trim())
        .sort((a, b) => {
          const quality = (value: string) =>
            Number(value.match(/;q=([0-9.]+)/)?.[1] ?? 1);
          return quality(b) - quality(a);
        })[0]
        ?.split(";")[0];

      const lang =
        normalizeLanguage(req.query?.lang) ||
        normalizeLanguage(req.cookies?.lang) ||
        normalizeLanguage(headerLanguage) ||
        i18n.getLanguage();

      await i18n.ensureLanguageLoaded(lang);
      req.language = lang;
      req.t = i18n.getTranslator(lang);
      next();
    } catch (error) {
      next(error);
    }
  };
}
