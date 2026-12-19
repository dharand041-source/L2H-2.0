'use client';

import { Link, useRouter } from '@/i18n/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ArrowRight, CheckCircle2, Compass, Layers } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  R2ExtractedSkill,
  R2_REVIEW_CATEGORIES,
  mapSkillToReviewCategory,
  recommendCareerRolesTS,
} from '@/lib/r2/r2-engine';
import {
  readR2ConfirmedSkills,
  readR2WorkflowProgress,
  readSessionResumeSummary,
  saveR2ConfirmedSkills,
  saveR2WorkflowProgress,
} from '@/lib/r2/workflow-state';

export default function RecommendedCareersPage() {
  const tCareer = useTranslations('Career');
  const router = useRouter();
  const { state, setTargetRole } = useCandidateState();
  const [r2Skills, setR2Skills] = useState<R2ExtractedSkill[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const sessionSummary = useMemo(() => readSessionResumeSummary(), []);

  useEffect(() => {
    const prog = readR2WorkflowProgress();
    setSelectedSlug(prog.targetRoleSlug || state.targetCareerSlug || '');
    const local = readR2ConfirmedSkills();
    if (local.length > 0) setR2Skills(local);

    const uid = state.user.email || state.user.id || 'demo-learner';
    fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.skills) && data.skills.length > 0) {
          setR2Skills(data.skills);
          saveR2ConfirmedSkills(data.skills);
        }
      })
      .catch(() => {});
  }, [state.targetCareerSlug, state.user.email, state.user.id]);

  const confirmedSkillIds = useMemo(() => {
    const r2Confirmed = r2Skills.filter((s) => s.is_confirmed).map((s) => s.skill_id);
    if (r2Confirmed.length > 0) return r2Confirmed;
    return state.skills.filter((s) => s.currentLevel !== 'L0').map((s) => s.name);
  }, [r2Skills, state.skills]);

  const activeCategories = useMemo(() => {
    const set = new Set<string>();
    r2Skills
      .filter((s) => s.is_confirmed)
      .forEach((s) => set.add(mapSkillToReviewCategory(s.category, s.skill_id)));
    return Array.from(set);
  }, [r2Skills]);

  const { insufficientData, recommendations } = useMemo(
    () => recommendCareerRolesTS(confirmedSkillIds),
    [confirmedSkillIds]
  );

  const handleSelectTargetRole = async (roleSlug: string) => {
    setSelectedSlug(roleSlug);
    await setTargetRole(roleSlug);
    saveR2WorkflowProgress({
      targetRoleSlug: roleSlug,
      completedStages: ['career'],
    });
    router.push(ROUTES.app.skills.analysis);
  };

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="editorial-badge bg-brand-yellow text-brand-ink mb-2">
            {tCareer('recBadge')}
          </span>
          <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
            {tCareer('recPageTitle')}
          </h1>
          <p className="text-sm text-brand-ink/80 max-w-2xl mt-1">
            {tCareer('recSub', { count: confirmedSkillIds.length })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ROUTES.app.resume.home}>
            <Button variant="outline" size="sm">{tCareer('editResumeSkills')}</Button>
          </Link>
          <Link href={ROUTES.app.career.atlas}>
            <Button variant="outline" size="sm">{tCareer('fullAtlasBtn')}</Button>
          </Link>
        </div>
      </div>

      {/* Career Profile Summary Card (Step 6) */}
      <Card className="p-5 bg-brand-paper space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-brand-orange" />
          <h2 className="font-display text-xl font-bold uppercase text-brand-ink">
            {tCareer('profileSummaryTitle')}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-brand-cream border border-brand-ink/20">
            <div className="font-bold uppercase text-[10px] text-brand-ink/60">{tCareer('confirmedTechStrengths')}</div>
            <div className="font-bold text-brand-ink mt-1">{tCareer('confirmedCountLabel', { count: confirmedSkillIds.length })}</div>
            <div className="text-brand-ink/75 mt-1">
              {tCareer('categoriesPrefix')} {activeCategories.join(', ') || R2_REVIEW_CATEGORIES[0]}
            </div>
          </div>
          <div className="p-3 bg-brand-cream border border-brand-ink/20">
            <div className="font-bold uppercase text-[10px] text-brand-ink/60">{tCareer('projEduBackground')}</div>
            <div className="font-bold text-brand-ink mt-1">
              {tCareer('parsedEvidenceSummary', { projects: sessionSummary?.projects?.length || 0, edu: sessionSummary?.education?.length || 0 })}
            </div>
            <div className="text-brand-ink/75 mt-1">{tCareer('groundedInResume')}</div>
          </div>
          <div className="p-3 bg-brand-cream border border-brand-ink/20">
            <div className="font-bold uppercase text-[10px] text-brand-ink/60">{tCareer('selectedTargetRole')}</div>
            <div className="font-bold text-brand-ink mt-1">{selectedSlug || state.targetCareerSlug || tCareer('notYetSelected')}</div>
            <div className="text-brand-ink/75 mt-1">{tCareer('selectBelowHint')}</div>
          </div>
        </div>

        {insufficientData && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              {tCareer('insufficientSkillsNotice', { count: confirmedSkillIds.length })}
            </span>
            <Link href={ROUTES.app.resume.home} className="font-bold text-brand-orange underline">
              {tCareer('goToResumeSkills')} &rarr;
            </Link>
          </div>
        )}
      </Card>

      {/* 10 Supported Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {recommendations.map((rec, idx) => {
          const isSelected = (selectedSlug || state.targetCareerSlug) === rec.role.role_slug;
          return (
            <Card key={rec.role.role_slug} accentBorder="orange" className="flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={idx < 3 ? 'yellow' : 'default'}>
                    {tCareer('rankRequiredMatch', { rank: idx + 1, matched: rec.matchedRequired.length, total: rec.role.required_skills.length })}
                  </Badge>
                  <span className="text-[11px] font-mono text-brand-ink/70 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> {rec.role.job_categories[0]}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                  {rec.role.role_title}
                </h2>
                <p className="text-xs text-brand-ink/80 leading-relaxed">{rec.role.description}</p>

                <div className="p-2.5 bg-brand-cream/70 border border-brand-ink/15 text-xs font-medium text-brand-ink">
                  <strong>{tCareer('whyItFits')}</strong> {rec.suitabilityReason}
                </div>

                <div className="text-xs space-y-1">
                  <div>
                    <strong className="text-emerald-800">{tCareer('existingMatching')}</strong>{' '}
                    {[...rec.matchedRequired, ...rec.matchedPreferred].join(', ') || tCareer('noneConfirmedYet')}
                  </div>
                  <div>
                    <strong className="text-brand-rose">{tCareer('missingRequiredSkills')}</strong>{' '}
                    {rec.missingRequired.join(', ') || tCareer('noneCoreCovered')}
                  </div>
                  <div>
                    <strong className="text-brand-ink/75">{tCareer('preferredDevOpps')}</strong>{' '}
                    {rec.missingPreferred.join(', ') || tCareer('prefCovered')}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-brand-ink/15 flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-brand-ink/60">
                  {tCareer('reqPrefCount', { req: rec.role.required_skills.length, pref: rec.role.preferred_skills.length })}
                </span>
                {isSelected ? (
                  <Link href={ROUTES.app.skills.analysis}>
                    <Button variant="primary" size="sm">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" /> {tCareer('activeViewGaps')} &rarr;
                    </Button>
                  </Link>
                ) : (
                  <Button variant="accent" size="sm" onClick={() => handleSelectTargetRole(rec.role.role_slug)}>
                    {tCareer('selectAnalyzeGaps')} <ArrowRight className="w-3 h-3 ml-1 inline" />
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
