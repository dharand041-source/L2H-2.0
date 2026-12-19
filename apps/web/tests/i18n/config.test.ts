import { describe, expect, it } from 'vitest';
import { LOCALE_LABELS, SUPPORTED_LOCALES, routing } from '@/i18n/routing';
import {
  extractLocaleFromPathname,
  isSupportedLocale,
  normalizeLocale,
  prefixPathnameWithLocale,
} from '@/i18n/locale-utils';
import enMessages from '../../messages/en.json';
import teMessages from '../../messages/te.json';
import hiMessages from '../../messages/hi.json';

describe('i18n Configuration & Locale Utilities', () => {
  it('configures English, Telugu, and Hindi with English as defaultLocale', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'te', 'hi']);
    expect(routing.locales).toEqual(['en', 'te', 'hi']);
    expect(routing.defaultLocale).toBe('en');
    expect(routing.localePrefix).toBe('always');
    expect(LOCALE_LABELS).toEqual({
      en: 'English',
      te: 'తెలుగు',
      hi: 'हिन्दी',
    });
  });

  it('validates supported locales and falls back unsupported locales to en', () => {
    expect(isSupportedLocale('en')).toBe(true);
    expect(isSupportedLocale('te')).toBe(true);
    expect(isSupportedLocale('hi')).toBe(true);
    expect(isSupportedLocale('fr')).toBe(false);
    expect(isSupportedLocale(null)).toBe(false);

    expect(normalizeLocale('te-IN')).toBe('te');
    expect(normalizeLocale('HI_in')).toBe('hi');
    expect(normalizeLocale('de-DE')).toBe('en');
    expect(normalizeLocale(undefined)).toBe('en');
  });

  it('extracts and prefixes locale segments without double-prefixing', () => {
    expect(extractLocaleFromPathname('/te/app/dashboard')).toEqual({
      locale: 'te',
      pathnameWithoutLocale: '/app/dashboard',
    });
    expect(extractLocaleFromPathname('/hi')).toEqual({
      locale: 'hi',
      pathnameWithoutLocale: '/',
    });
    expect(extractLocaleFromPathname('/app/opportunities')).toEqual({
      locale: null,
      pathnameWithoutLocale: '/app/opportunities',
    });

    expect(prefixPathnameWithLocale('/app/resume', 'te')).toBe('/te/app/resume');
    expect(prefixPathnameWithLocale('/te/app/resume', 'hi')).toBe('/hi/app/resume');
    expect(prefixPathnameWithLocale('/', 'hi')).toBe('/hi');
  });

  it('loads authentic English, Telugu, and Hindi message bundles', () => {
    expect(enMessages.Navigation.careerDashboard).toBeTruthy();
    expect(teMessages.Navigation.careerDashboard).toMatch(/[\u0C00-\u0C7F]/);
    expect(hiMessages.Navigation.careerDashboard).toMatch(/[\u0900-\u097F]/);
  });
});
