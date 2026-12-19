'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';

export default function HowItWorksPage() {
  const t = useTranslations('PublicPages');
  const tHome = useTranslations('Home');
  const tCommon = useTranslations('Common');
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean>(false);

  React.useEffect(() => {
    let isMounted = true;
    async function checkAuth() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (isMounted) setIsAuthenticated(Boolean(user));
      } catch {}
    }
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const journeyHref = isAuthenticated ? ROUTES.app.dashboard : ROUTES.auth.login;

  const steps = [
    { num: '01', title: tHome('phase1Title'), lead: tHome('phase1Tag'), desc: tHome('phase1Lead') },
    { num: '02', title: tHome('phase2Title'), lead: tHome('phase2Tag'), desc: tHome('phase2Lead') },
    { num: '03', title: tHome('phase3Title'), lead: tHome('phase3Tag'), desc: tHome('phase3Lead') },
    { num: '04', title: tHome('phase4Title'), lead: tHome('phase4Tag'), desc: tHome('phase4Lead') },
    { num: '05', title: tHome('phase5Title'), lead: tHome('phase5Tag'), desc: tHome('phase5Lead') },
    { num: '06', title: tHome('phase6Title'), lead: tHome('phase6Tag'), desc: tHome('phase6Lead') },
    { num: '07', title: tHome('phase7Title'), lead: tHome('phase7Tag'), desc: tHome('phase7Lead') },
  ];

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col bg-grid-subtle">
      <EditorialNav />

      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="border-b-[1.5px] border-brand-ink pb-8 space-y-3">
            <span className="editorial-badge bg-brand-yellow text-brand-ink text-xs">
              {tHome('loopBadge')}
            </span>
            <h1 className="font-display-hero text-brand-ink tracking-tight">
              {t('howItWorksTitle')}
            </h1>
            <p className="text-lg sm:text-xl text-brand-ink/80 max-w-3xl font-medium leading-relaxed">
              {t('howItWorksSubtitle')}
            </p>
          </div>

          <div className="space-y-6">
            {steps.map((st) => (
              <div
                key={st.num}
                className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-2">
                    <span className="font-display text-5xl font-bold text-brand-orange">
                      {st.num}
                    </span>
                  </div>
                  <div className="md:col-span-10 space-y-2">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-brand-ink">
                      {st.title}
                    </h2>
                    <p className="text-sm font-bold text-brand-orange">
                      {st.lead}
                    </p>
                    <p className="text-xs sm:text-sm text-brand-ink/85 font-medium leading-relaxed">
                      {st.desc}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-brand-ink text-brand-paper p-8 sm:p-12 text-center space-y-6 shadow-editorial">
            <h3 className="font-display text-4xl sm:text-5xl uppercase text-white font-bold">
              {tHome('ctaSectionHeading1')} {tHome('ctaSectionHeading2')}
            </h3>
            <p className="text-sm sm:text-base text-brand-paper/80 max-w-xl mx-auto">
              {tHome('ctaSectionDescription')}
            </p>
            <div className="flex justify-center gap-4">
              <Link href={journeyHref}>
                <Button variant="accent" size="lg">
                  {isAuthenticated ? tHome('ctaDashboard') : tHome('ctaSectionStart')} <ArrowRight className="w-4 h-4 ml-2 inline" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-brand-cream border-t-[1.5px] border-brand-ink py-8 px-4 text-center text-xs font-semibold text-brand-ink/70">
        {tCommon('appName')} &bull; {tHome('footerTagline')}
      </footer>
    </div>
  );
}
