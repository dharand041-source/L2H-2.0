'use client';

import { Link, useRouter } from '@/i18n/navigation';
import React, { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { savePendingRoleSlug, useCandidateState } from '@/lib/data/state-store';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/routes';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function PublicCareerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;
  const role = getCareerBySlug(slug);
  const { setTargetRole } = useCandidateState();
  const [isSelecting, setIsSelecting] = useState(false);
  const tCareer = useTranslations('Career');

  const handleStartRoleJourney = async () => {
    if (!role || isSelecting) return;
    setIsSelecting(true);
    savePendingRoleSlug(role.slug);
    try {
      if (isSupabaseConfigured()) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await setTargetRole(role.slug);
          router.push(ROUTES.app.dashboard);
          return;
        }
      }
    } catch {}
    router.push(`${ROUTES.auth.signup}?role=${encodeURIComponent(role.slug)}`);
  };

  if (!role) {
    return (
      <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col">
        <EditorialNav />
        <main className="flex-1 py-20 text-center space-y-4">
          <div className="w-12 h-12 bg-brand-rose text-white rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl uppercase text-brand-ink">{tCareer('notFoundTitle')}</h1>
          <Link href={ROUTES.public.careers}>
            <Button variant="primary">{tCareer('returnToAtlas')}</Button>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col bg-grid-subtle">
      <EditorialNav />

      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
            <Link href={ROUTES.public.careers} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
              <ArrowLeft className="w-4 h-4" /> {tCareer('backToAtlas')}
            </Link>
            <Badge variant={role.track === 'TECHNICAL' ? 'default' : 'yellow'}>{role.track}</Badge>
          </div>

          <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-4">
            <span className="editorial-badge bg-brand-yellow text-brand-ink text-xs">{role.category}</span>
            <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
              {role.title}
            </h1>
            <p className="text-base text-brand-ink/90 font-medium leading-relaxed max-w-3xl">
              {role.description}
            </p>

            <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold text-brand-ink/80 border-t border-brand-ink/10">
              <div>{tCareer('salaryBenchmark')} <strong className="text-brand-ink">{role.averageSalary}</strong></div>
              <div>&bull;</div>
              <div>{tCareer('growthRate')} <strong className="text-brand-orange">{role.growthRate}</strong></div>
              <div>&bull;</div>
              <div>{tCareer('complexity')} <strong>{role.complexity}</strong></div>
            </div>

            <div className="pt-4 flex gap-3">
              <Button variant="primary" size="lg" onClick={handleStartRoleJourney} disabled={isSelecting}>
                {isSelecting ? tCareer('savingRole') : tCareer('startRoleJourney', { role: role.title })}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-4">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink pb-2 border-b border-brand-ink/20">
                {tCareer('coreResponsibilities')}
              </h2>
              <div className="space-y-2">
                {role.responsibilities.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs font-medium text-brand-ink leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-4">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink pb-2 border-b border-brand-ink/20">
                {tCareer('requiredCompetencies')}
              </h2>
              <div className="space-y-2.5">
                {role.requiredSkills.map((s) => (
                  <div key={s.name} className="p-2.5 bg-brand-cream border border-brand-ink/20 text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold">{s.name}</span>
                      <Badge variant="yellow">{s.level}</Badge>
                    </div>
                    <p className="text-[11px] text-brand-ink/75">{s.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-brand-cream border-t-[1.5px] border-brand-ink py-8 px-4 text-center text-xs font-semibold text-brand-ink/70">
        {tCareer('publicSpecFooter')}
      </footer>
    </div>
  );
}
