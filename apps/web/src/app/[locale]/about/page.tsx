'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/lib/routes';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { Button } from '@/components/ui/button';

export default function AboutPage() {
  const t = useTranslations('PublicPages');
  const tCommon = useTranslations('Common');
  const tNav = useTranslations('Navigation');

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col bg-grid-subtle">
      <EditorialNav />

      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10">
          <div className="border-b-[1.5px] border-brand-ink pb-8 space-y-3">
            <span className="editorial-badge bg-brand-orange text-white text-xs">
              {tNav('aboutEthics')}
            </span>
            <h1 className="font-display-hero text-brand-ink tracking-tight">
              {t('aboutTitle')}
            </h1>
            <p className="text-lg text-brand-ink/80 leading-relaxed font-medium">
              {t('aboutSubtitle')}
            </p>
          </div>

          <div className="space-y-6 text-sm text-brand-ink/90 font-medium leading-relaxed">
            <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                1. {t('resourcesTitle')}
              </h2>
              <p>{t('resourcesSubtitle')}</p>
            </div>

            <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                2. {t('howItWorksTitle')}
              </h2>
              <p>{t('howItWorksSubtitle')}</p>
            </div>

            <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-3">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                3. {t('ethicsTitle')}
              </h2>
              <p>{t('ethicsSubtitle')}</p>
            </div>
          </div>

          <div className="pt-4 flex justify-between items-center">
            <Link href={ROUTES.public.ethics}>
              <Button variant="outline" size="md">{tNav('ethics')} →</Button>
            </Link>
            <Link href={ROUTES.auth.signup}>
              <Button variant="primary" size="md">{tNav('getStarted')} →</Button>
            </Link>
          </div>
        </div>
      </main>

      <footer className="bg-brand-cream border-t-[1.5px] border-brand-ink py-8 px-4 text-center text-xs font-semibold text-brand-ink/70">
        {tCommon('appName')} &bull; {tNav('aboutEthics')}
      </footer>
    </div>
  );
}
