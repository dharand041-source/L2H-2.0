'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
            Career Profile Analysis &amp; Recommendations
          </span>
          <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
            Recommended Career Roles
          </h1>
          <p className="text-sm text-brand-ink/80 max-w-2xl mt-1">
            Ranked strictly by explainable overlap between your {confirmedSkillIds.length} confirmed skills and the 10 supported technical roles. No fabricated percentages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ROUTES.app.resume.home}>
            <Button variant="outline" size="sm">Edit Resume &amp; Skills</Button>
          </Link>
          <Link href={ROUTES.app.career.atlas}>
            <Button variant="outline" size="sm">Full Atlas</Button>
          </Link>
        </div>
      </div>

      {/* Career Profile Summary Card (Step 6) */}
      <Card className="p-5 bg-brand-paper space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-brand-orange" />
          <h2 className="font-display text-xl font-bold uppercase text-brand-ink">
            Career Profile Summary
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-brand-cream border border-brand-ink/20">
            <div className="font-bold uppercase text-[10px] text-brand-ink/60">Confirmed Technical Strengths</div>
            <div className="font-bold text-brand-ink mt-1">{confirmedSkillIds.length} Confirmed Skills</div>
            <div className="text-brand-ink/75 mt-1">
              Categories: {activeCategories.join(', ') || R2_REVIEW_CATEGORIES[0]}
            </div>
          </div>
          <div className="p-3 bg-brand-cream border border-brand-ink/20">
            <div className="font-bold uppercase text-[10px] text-brand-ink/60">Project &amp; Education Background</div>
            <div className="font-bold text-brand-ink mt-1">
              {sessionSummary?.projects?.length || 0} Parsed Projects &bull; {sessionSummary?.education?.length || 0} Education Entries
            </div>
            <div className="text-brand-ink/75 mt-1">Grounded strictly in extracted resume evidence.</div>
          </div>
          <div className="p-3 bg-brand-cream border border-brand-ink/20">
            <div className="font-bold uppercase text-[10px] text-brand-ink/60">Selected Target Role</div>
            <div className="font-bold text-brand-ink mt-1">{selectedSlug || state.targetCareerSlug || 'Not yet selected'}</div>
            <div className="text-brand-ink/75 mt-1">Select any role below to open My Skill Gaps.</div>
          </div>
        </div>

        {insufficientData && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              Insufficient resume skill information ({confirmedSkillIds.length} confirmed skill{confirmedSkillIds.length === 1 ? '' : 's'}). Upload your resume or confirm at least 2 skills in Resume &amp; Skills for stronger recommendations.
            </span>
            <Link href={ROUTES.app.resume.home} className="font-bold text-brand-orange underline">
              Go to Resume &amp; Skills &rarr;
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
                    Rank #{idx + 1} &bull; {rec.matchedRequired.length}/{rec.role.required_skills.length} Required Match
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
                  <strong>Why it fits:</strong> {rec.suitabilityReason}
                </div>

                <div className="text-xs space-y-1">
                  <div>
                    <strong className="text-emerald-800">Existing Matching Skills:</strong>{' '}
                    {[...rec.matchedRequired, ...rec.matchedPreferred].join(', ') || 'None confirmed yet'}
                  </div>
                  <div>
                    <strong className="text-brand-rose">Missing Required Skills:</strong>{' '}
                    {rec.missingRequired.join(', ') || 'None — core requirements covered'}
                  </div>
                  <div>
                    <strong className="text-brand-ink/75">Preferred / Development Opportunities:</strong>{' '}
                    {rec.missingPreferred.join(', ') || 'Preferred requirements covered'}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-brand-ink/15 flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-brand-ink/60">
                  Required: {rec.role.required_skills.length} &bull; Preferred: {rec.role.preferred_skills.length}
                </span>
                {isSelected ? (
                  <Link href={ROUTES.app.skills.analysis}>
                    <Button variant="primary" size="sm">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" /> Active &bull; View Skill Gaps &rarr;
                    </Button>
                  </Link>
                ) : (
                  <Button variant="accent" size="sm" onClick={() => handleSelectTargetRole(rec.role.role_slug)}>
                    Select &amp; Analyze Gaps <ArrowRight className="w-3 h-3 ml-1 inline" />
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
