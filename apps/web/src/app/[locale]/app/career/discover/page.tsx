'use client';

import { Link, useRouter } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ArrowRight, Target } from 'lucide-react';
import { PRIMARY_CAREER_ROLES, getCareerBySlug } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { CareerRolePicker } from '@/components/career/career-role-picker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function CareerDiscoveryPage() {
  const tCareer = useTranslations('Career');
  const tCommon = useTranslations('Common');
  const router = useRouter();
  const { state, setTargetRole } = useCandidateState();
  const [selectedSlug, setSelectedSlug] = useState(state.targetCareerSlug || '');

  useEffect(() => {
    setSelectedSlug(state.targetCareerSlug || '');
  }, [state.targetCareerSlug]);

  const selectedRole = selectedSlug ? getCareerBySlug(selectedSlug) : undefined;

  const handleConfirm = async () => {
    if (!selectedSlug) return;
    await setTargetRole(selectedSlug);
    router.push(ROUTES.app.assessments.baseline);
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2">
          <Badge variant="yellow">{tCareer('discBadge', { count: PRIMARY_CAREER_ROLES.length })}</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {tCareer('discTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            {tCareer('discSub')}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link href={ROUTES.app.career.goals}>
            <Button variant="outline" size="md" className="rounded-xl">
              <Target className="w-4 h-4 mr-2" />
              {tCareer('activeCareerGoalBtn')}
            </Button>
          </Link>
          <Button
            variant="accent"
            size="md"
            disabled={!selectedSlug}
            onClick={handleConfirm}
            className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
          >
            {tCommon('continue')} &rarr;
          </Button>
        </div>
      </div>

      {/* Role Picker */}
      <Card className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <CareerRolePicker
          selectedSlug={selectedSlug}
          onSelect={(slug) => setSelectedSlug(slug)}
        />

        {selectedRole && (
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-[#475569]">
              {tCareer('selectedGoalLabel')}{' '}
              <strong className="text-[#1E293B]">{selectedRole.title}</strong> ({selectedRole.codingLanguages.join(', ')})
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={ROUTES.app.career.detail(selectedRole.slug)}
                className="text-xs font-bold uppercase text-[#4F46E5] hover:underline"
              >
                {tCareer('viewFullBlueprint')}
              </Link>
              <Button
                variant="accent"
                size="md"
                onClick={handleConfirm}
                className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white"
              >
                <span>{tCareer('startRoleDiagnostic')}</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
