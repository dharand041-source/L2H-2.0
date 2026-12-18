'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Target, CheckCircle2, ArrowRight, Compass, RefreshCw } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { CareerRolePicker } from '@/components/career/career-role-picker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function CareerGoalsPage() {
  const { state, setTargetRole } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [selectedRoleSlug, setSelectedRoleSlug] = useState(state.targetCareerSlug || '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setSelectedRoleSlug(state.targetCareerSlug || '');
  }, [state.targetCareerSlug]);

  const handleSaveGoal = async () => {
    if (!selectedRoleSlug || selectedRoleSlug === state.targetCareerSlug) return;
    await setTargetRole(selectedRoleSlug);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const hasChanged = Boolean(selectedRoleSlug && selectedRoleSlug !== state.targetCareerSlug);

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2">
          <Badge variant="yellow">Target Career Alignment</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            Career Goals
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            Manage your primary career role. Saving a career goal synchronizes assessments, learning tutorials, coding practice, ATS resume checks, interview prep, and matched jobs.
          </p>
        </div>
        <Link href={ROUTES.app.career.discover}>
          <Button variant="outline" size="md" className="rounded-xl">
            <Compass className="w-4 h-4 mr-2" />
            Career Discovery
          </Button>
        </Link>
      </div>

      {/* Active Goal Overview Card */}
      <Card className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569] block mb-1">
              Active Target Career
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#1E293B] flex items-center gap-2">
                <Target className="w-6 h-6 text-[#4F46E5]" />
                {currentRole?.title || 'Select a Career Goal'}
              </h2>
              {currentRole && (
                <Badge variant="pink" className="text-xs">
                  {currentRole.categoryGroup}
                </Badge>
              )}
            </div>
            {currentRole && (
              <p className="text-sm text-[#475569] mt-1">{currentRole.shortDesc}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-[#FEF3C7] border border-amber-200 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#475569] block">
                Role Readiness
              </span>
              <span className="font-display text-2xl font-bold text-[#1E293B]">
                {state.readinessScore}%
              </span>
            </div>
          </div>
        </div>

        {/* Interactive 5-Category Career Role Picker */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                Change Career Role
              </h3>
              <p className="text-xs text-[#475569]">
                Pick a role from the 17-role catalog below and click Save Career Goal to switch context.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A34A] bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="w-4 h-4" />
                  Career Goal Synced Across App
                </span>
              )}
              <Button
                variant="accent"
                size="md"
                onClick={handleSaveGoal}
                disabled={!hasChanged}
                className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Save Career Goal &rarr;
              </Button>
            </div>
          </div>

          <CareerRolePicker
            selectedSlug={selectedRoleSlug}
            onSelect={(slug) => setSelectedRoleSlug(slug)}
          />
        </div>
      </Card>

      {/* Core Skills & Next Steps */}
      <Card className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold uppercase text-[#1E293B]">
              Core Role Languages &amp; Readiness Links
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Readiness updates strictly from Assessments, Learning Hub, and Practice Arena completions.
            </p>
          </div>
          {currentRole && (
            <div className="flex flex-wrap gap-1.5">
              {currentRole.codingLanguages.map((lang) => (
                <span
                  key={lang}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#1E293B] text-white"
                >
                  {lang}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <Link
            href={ROUTES.app.assessments.baseline}
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#4F46E5] hover:bg-[#EEF2FF]/50 transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-sm font-bold text-[#1E293B]">Tiered Diagnostic</div>
              <div className="text-xs text-[#475569]">Beginner, Intermediate, Advanced</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4F46E5]" />
          </Link>
          <Link
            href={ROUTES.app.learning.home}
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#4F46E5] hover:bg-[#EEF2FF]/50 transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-sm font-bold text-[#1E293B]">Learning Hub</div>
              <div className="text-xs text-[#475569]">Curated role tutorials</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4F46E5]" />
          </Link>
          <Link
            href={ROUTES.app.practice.home}
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#4F46E5] hover:bg-[#EEF2FF]/50 transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-sm font-bold text-[#1E293B]">Practice Arena</div>
              <div className="text-xs text-[#475569]">5/5 I/O code verification</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4F46E5]" />
          </Link>
        </div>
      </Card>
    </div>
  );
}
