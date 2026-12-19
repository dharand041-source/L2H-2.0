import { SUPPORTED_LOCALES, type AppLocale } from './routing';

export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';
export const LOCALE_STORAGE_KEY = 'l2h_locale';

export function isSupportedLocale(value?: string | null): value is AppLocale {
  return Boolean(value && (SUPPORTED_LOCALES as readonly string[]).includes(value));
}

export function normalizeLocale(value?: string | null): AppLocale {
  if (!value) return 'en';
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return isSupportedLocale(base) ? base : 'en';
}

export function extractLocaleFromPathname(pathname: string): {
  locale: AppLocale | null;
  pathnameWithoutLocale: string;
} {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const segments = normalized.split('/');
  const maybeLocale = segments[1];
  if (isSupportedLocale(maybeLocale)) {
    const rest = `/${segments.slice(2).join('/')}`;
    return {
      locale: maybeLocale,
      pathnameWithoutLocale: rest === '/' ? '/' : rest.replace(/\/+$/, '') || '/',
    };
  }
  return {
    locale: null,
    pathnameWithoutLocale: normalized,
  };
}

export function prefixPathnameWithLocale(path: string, locale: AppLocale): string {
  if (!path.startsWith('/')) return path;
  const { locale: existing, pathnameWithoutLocale } = extractLocaleFromPathname(path);
  const cleanPath = existing ? pathnameWithoutLocale : path;
  return cleanPath === '/' ? `/${locale}` : `/${locale}${cleanPath}`;
}

export function getClientActiveLocale(): AppLocale {
  if (typeof window === 'undefined') return 'en';
  const fromPath = extractLocaleFromPathname(window.location.pathname).locale;
  if (fromPath) return fromPath;
  try {
    const fromStorage = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(fromStorage)) return fromStorage;
  } catch {}
  const cookieMatch = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=([^;]+)/);
  if (cookieMatch) {
    const decodedCookie = decodeURIComponent(cookieMatch[1]);
    if (isSupportedLocale(decodedCookie)) {
      return decodedCookie;
    }
  }
  return 'en';
}

export function persistClientLocalePreference(locale: AppLocale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {}
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax${secureFlag}`;
}

export function getLocaleHeaders(localeOverride?: string): Record<string, string> {
  const locale = localeOverride ? normalizeLocale(localeOverride) : getClientActiveLocale();
  return {
    'X-L2H-Locale': locale,
    'Accept-Language': locale,
  };
}
