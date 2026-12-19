import React from 'react';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';

export const metadata = {
  title: 'Platform System Diagnostics | Learn2Hire 2.0',
  description: 'Component integration checks and quality assurance overview for Learn2Hire 2.0.',
};

export default async function PublicValidationPage() {
  const t = await getTranslations('PublicPages');
  const tNav = await getTranslations('Navigation');
  const tAccount = await getTranslations('Account');

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-ink/15 pb-4">
            <div>
              <span className="editorial-badge bg-brand-orange text-white text-[10px]">
                {tAccount('validationTitle')}
              </span>
              <h1 className="font-display text-3xl md:text-4xl font-bold uppercase mt-2">
                {t('validationTitle')}
              </h1>
            </div>
          </div>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link href={ROUTES.app.validation}>
              <Button variant="primary" size="lg" className="gap-2">
                {tAccount('validationTitle')} <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href={ROUTES.public.howItWorks}>
              <Button variant="outline" size="lg">
                {tNav('howItWorks')}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
