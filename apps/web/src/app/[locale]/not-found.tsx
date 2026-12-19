'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';

export default function LocaleNotFound() {
  const t = useTranslations('Common');
  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-900/10 p-8 text-center space-y-4 shadow-editorial">
        <h1 className="font-display text-3xl font-bold text-brand-ink">{t('notFoundTitle')}</h1>
        <p className="text-sm text-brand-ink/75">{t('notFoundDescription')}</p>
        <Link href="/">
          <Button variant="primary" size="md">
            {t('backToHome')}
          </Button>
        </Link>
      </div>
    </div>
  );
}
