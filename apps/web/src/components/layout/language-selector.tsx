'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { LOCALE_LABELS, SUPPORTED_LOCALES, type AppLocale } from '@/i18n/routing';
import { isSupportedLocale, persistClientLocalePreference } from '@/i18n/locale-utils';

interface LanguageSelectorProps {
  compact?: boolean;
  className?: string;
}

const LanguageSelectorInner: React.FC<LanguageSelectorProps> = ({
  compact = false,
  className = '',
}) => {
  const locale = useLocale();
  const activeLocale: AppLocale = isSupportedLocale(locale) ? locale : 'en';
  const t = useTranslations('Language');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    persistClientLocalePreference(activeLocale);
  }, [activeLocale]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleSelectLocale = (nextLocale: AppLocale) => {
    setOpen(false);
    if (nextLocale === activeLocale) return;

    persistClientLocalePreference(nextLocale);

    const safePathname = pathname && pathname.startsWith('/') ? pathname : '/';
    const queryEntries: Record<string, string> = {};
    searchParams?.forEach((value, key) => {
      queryEntries[key] = value;
    });

    try {
      if (Object.keys(queryEntries).length > 0) {
        router.replace({ pathname: safePathname, query: queryEntries }, { locale: nextLocale });
      } else {
        router.replace(safePathname, { locale: nextLocale });
      }
    } catch {
      router.replace('/', { locale: nextLocale });
    }
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('selectLanguage')}
        data-testid="language-selector-trigger"
        className={`inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-900/12 shadow-editorial-sm text-brand-ink hover:border-brand-orange/40 hover:text-brand-orange transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs font-semibold' : 'px-3 py-1.5 text-xs font-semibold'
        }`}
      >
        <Globe className="w-3.5 h-3.5 text-brand-orange shrink-0" />
        <span className="whitespace-nowrap">{LOCALE_LABELS[activeLocale]}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('selectLanguage')}
          data-testid="language-selector-menu"
          className="absolute right-0 mt-2 w-40 rounded-2xl bg-white border border-slate-900/12 shadow-editorial py-1.5 z-[100]"
        >
          {SUPPORTED_LOCALES.map((loc) => {
            const isSelected = loc === activeLocale;
            return (
              <li key={loc} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  data-testid={`language-option-${loc}`}
                  onClick={() => handleSelectLocale(loc)}
                  className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-brand-cream/80 text-brand-orange font-bold'
                      : 'text-brand-ink hover:bg-brand-cream/50'
                  }`}
                >
                  <span>{LOCALE_LABELS[loc]}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-brand-orange shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const LanguageSelector: React.FC<LanguageSelectorProps> = (props) => {
  return (
    <Suspense
      fallback={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-900/12 px-3 py-1.5 text-xs font-semibold text-brand-ink">
          <Globe className="w-3.5 h-3.5 text-brand-orange shrink-0" />
          <span>English</span>
        </span>
      }
    >
      <LanguageSelectorInner {...props} />
    </Suspense>
  );
};
