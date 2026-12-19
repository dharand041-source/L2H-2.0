import { defineRouting } from 'next-intl/routing';

export const SUPPORTED_LOCALES = ['en', 'te', 'hi'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: 'English',
  te: 'తెలుగు',
  hi: 'हिन्दी',
};

export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: 'en',
  localePrefix: 'always',
});
