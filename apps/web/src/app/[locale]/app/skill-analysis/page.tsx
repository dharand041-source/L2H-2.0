'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';
import { formatDynamicPriority } from '@/i18n/dynamic-labels';

import {
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Award,
  Layers,
  Sparkles,
  BookOpen,
  Code2,
  FolderGit2,
  RotateCcw
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug, mapCareerSlugToR1Pathway } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProgressRing } from '@/components/ui/progress-ring';
import {
  R2ExtractedSkill,
  buildDetailedSkillGapAnalysisTS,
} from '@/lib/r2/r2-engine';
import {
  readR2ConfirmedSkills,
  readR2WorkflowProgress,
  saveR2ConfirmedSkills,
} from '@/lib/r2/workflow-state';

export default function SkillAnalysisPage() {
  const tSkills = useTranslations('Skills');
  const tDyn = useTranslations('Dynamic');
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);
  const isAssessed = state.assessmentScore !== undefined && state.assessmentScore > 0;
  const r1Pathway = mapCareerSlugToR1Pathway(state.targetCareerSlug);

  const [r2Skills, setR2Skills] = React.useState<R2ExtractedSkill[]>([]);
  const [targetRoleSlug, setTargetRoleSlug] = React.useState<string>('');

  React.useEffect(() => {
    const prog = readR2WorkflowProgress();
    setTargetRoleSlug(prog.targetRoleSlug || state.targetCareerSlug || 'full-stack-developer');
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

  const confirmedSkillIds = React.useMemo(
    () => r2Skills.filter((s) => s.is_confirmed).map((s) => s.skill_id),
    [r2Skills]
  );
  const r2GapComparison = React.useMemo(
    () =>
      buildDetailedSkillGapAnalysisTS(
        confirmedSkillIds,
        targetRoleSlug || state.targetCareerSlug || 'full-stack-developer'
      ),
    [confirmedSkillIds, targetRoleSlug, state.targetCareerSlug]
  );

  const gaps = state.skills.filter((s) => s.gap > 0);

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="border-b-[1.5px] border-brand-ink pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="editorial-badge bg-brand-rose text-white">
                {tSkills('gapEngineBadge')}
              </span>
              <span className="text-xs font-mono text-brand-ink/70 font-bold uppercase tracking-wider">
                {tSkills('escoBenchmarkTagline')}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
              {tSkills('analysisTitle')}
            </h1>
            <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
              {tSkills('analysisSubtitle', { role: currentRole?.title || tSkills('targetRoleBadge') })}
            </p>
          </div>

          <Link href={isAssessed ? ROUTES.app.learning.roadmap : ROUTES.app.assessments.baseline}>
            <Button variant="primary" size="md">
              {isAssessed ? `${tSkills('personalizedRoadmapBtn')} →` : `${tSkills('takeBaselineBtn')} →`}
            </Button>
          </Link>
        </div>
      </div>

      {/* Resume-to-Role Missing Skill Identification (A / B / C Categories) */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900/10 pb-4">
          <div>
            <Badge variant="yellow">{tSkills('r2ComparisonBadge')}</Badge>
            <h2 className="font-display text-2xl font-bold uppercase text-brand-ink mt-1">
              {tSkills('r2ComparisonHeading', { role: r2GapComparison.role.role_title, count: confirmedSkillIds.length })}
            </h2>
            <p className="text-xs text-brand-ink/75">
              {tSkills('r2ComparisonSub')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.app.career.recommended}>
              <Button variant="outline" size="sm">{tSkills('switchTargetRole')}</Button>
            </Link>
            <Link href={ROUTES.app.learning.roadmap}>
              <Button variant="accent" size="sm">{tSkills('openFiveLevelPath')} &rarr;</Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-emerald-50/70 border border-emerald-300 space-y-2">
            <div className="font-extrabold uppercase text-emerald-900">
              {tSkills('possessedCat', { count: r2GapComparison.possessedSkills.length })}
            </div>
            {r2GapComparison.possessedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {r2GapComparison.possessedSkills.map((sk) => (
                  <span key={sk.skill_id} className="px-2 py-0.5 bg-white border border-emerald-300 font-bold text-brand-ink">
                    &#10003; {sk.skill_name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-brand-ink/70">
                {tSkills('noConfirmedMatchPrefix')}{' '}
                <Link href={ROUTES.app.resume.home} className="underline font-bold text-brand-orange">
                  {tDyn('actionUploadResume')}
                </Link>.
              </p>
            )}
          </div>

          <div className="p-4 bg-red-50/60 border border-red-300 space-y-2">
            <div className="font-extrabold uppercase text-brand-rose">
              {tSkills('missingReqCat', { count: r2GapComparison.missingRequired.length })}
            </div>
            {r2GapComparison.missingRequired.length > 0 ? (
              <div className="space-y-2.5">
                {r2GapComparison.missingRequired.map((gap) => (
                  <div key={gap.skill_id} className="p-3 bg-white border border-brand-ink/20 space-y-1">
                    <div className="font-bold text-brand-ink">
                      {gap.skill_name}{' '}
                      <span className="text-[10px] font-mono text-brand-rose">({formatDynamicPriority(gap.priority, tDyn)})</span>
                    </div>
                    <p className="text-[11px] text-brand-ink/80"><strong>{tSkills('whatItMeans')}</strong> {gap.whatItMeans}</p>
                    <p className="text-[11px] text-brand-ink/80"><strong>{tSkills('whyItMatters')}</strong> {gap.whyItMatters}</p>
                    <p className="text-[11px] text-brand-ink/80"><strong>{tSkills('roleNeed')}</strong> {gap.whyNeededForRole}</p>
                    <p className="text-[11px] text-brand-ink/75">
                      <strong>{tSkills('prerequisites')}</strong> {gap.prerequisites.length > 0 ? gap.prerequisites.join(', ') : tDyn('none')}
                    </p>
                    <div className="pt-1.5 flex flex-wrap gap-2">
                      <Link
                        href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(gap.skill_id)}`}
                        className="text-[11px] font-bold text-brand-orange hover:underline inline-flex items-center gap-1"
                      >
                        <BookOpen className="w-3 h-3" /> {tSkills('learningResourceLink')} &rarr;
                      </Link>
                      <Link
                        href={
                          r1Pathway
                            ? `${ROUTES.app.practice.home}?role=${encodeURIComponent(r1Pathway)}`
                            : ROUTES.app.practice.home
                        }
                        className="text-[11px] font-bold text-brand-ink hover:text-brand-orange hover:underline inline-flex items-center gap-1"
                      >
                        <Code2 className="w-3 h-3" /> {tSkills('codingArenaLink')} &rarr;
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-emerald-900 font-bold">{tSkills('allRequiredConfirmed')}</p>
            )}
          </div>

          <div className="p-4 bg-brand-cream border border-brand-ink/20 space-y-2">
            <div className="font-extrabold uppercase text-brand-ink">
              {tSkills('preferredCat', { count: r2GapComparison.preferredSkillsStatus.length })}
            </div>
            <div className="space-y-1.5">
              {r2GapComparison.preferredSkillsStatus.map((pref) => (
                <div key={pref.skill_id} className="p-2.5 bg-white border border-brand-ink/15 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-brand-ink">{pref.skill_name}</span>
                    <Badge variant={pref.possessed ? 'yellow' : 'default'}>
                      {pref.possessed ? tSkills('possessedTag') : tSkills('strengthensProfile')}
                    </Badge>
                  </div>
                  {!pref.possessed && (
                    <p className="text-[11px] text-brand-ink/70">{pref.explanation.whyItMatters}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hero Readiness Overview */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="yellow">{tSkills('targetRoleBadge')}</Badge>
              <span className="font-display text-xl font-bold uppercase text-brand-ink">
                {currentRole?.title || 'Full-Stack Developer'}
              </span>
            </div>

            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-brand-ink/60 block">
                {tSkills('overallRoleReadiness')}
              </span>
              <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase text-brand-ink mt-1">
                {isAssessed ? (
                  <span className="text-brand-orange">{state.readinessScore}%</span>
                ) : (
                  <span className="text-brand-rose">{tSkills('notAssessedLabel')}</span>
                )}
              </h2>
            </div>

            <p className="text-sm text-brand-ink/85 font-medium leading-relaxed max-w-2xl">
              {!isAssessed
                ? tSkills('notAssessedAnalysisDesc')
                : tSkills('assessedAnalysisDesc', { score: state.readinessScore })}
            </p>

            <div className="pt-2">
              <Link href={isAssessed ? ROUTES.app.learning.roadmap : ROUTES.app.assessments.baseline}>
                <Button variant="accent" size="lg">
                  {!isAssessed ? `${tSkills('completeBaselineCta')} →` : `${tSkills('startClosingGapsCta')} →`}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-brand-cream border border-brand-ink/30 shadow-editorial-sm">
            {isAssessed ? (
              <ProgressRing
                progress={state.readinessScore}
                size={130}
                strokeWidth={10}
                color="#E43D12"
                label={tDyn('readiness')}
              />
            ) : (
              <div className="text-center space-y-2 py-4">
                <AlertCircle className="w-12 h-12 text-brand-rose mx-auto" />
                <span className="font-display text-lg uppercase font-bold text-brand-ink block">
                  {tSkills('awaitingAssessment')}
                </span>
                <span className="text-xs text-brand-ink/70 font-semibold block">
                  {tSkills('skillsBenchmarkedCount', { total: state.skills.length })}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Competency Step Matrix */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-brand-ink/20">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-brand-ink">
              {tSkills('competencyBreakdownHeading')}
            </h2>
            <span className="text-xs font-semibold text-brand-ink/60">
              {tSkills('evaluatedAgainstEsco')}
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-brand-ink/60 uppercase">
            {tSkills('coreCompetenciesCount', { count: state.skills.length })}
          </span>
        </div>

        <div className="space-y-3">
          {state.skills.map((skill) => {
            const hasGap = skill.gap > 0;

            return (
              <div
                key={skill.name}
                className="bg-brand-paper border-[1.5px] border-brand-ink p-5 shadow-editorial flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                {/* Skill Name & Priority */}
                <div className="space-y-1.5 md:w-1/3">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl font-bold uppercase text-brand-ink">
                      {skill.name}
                    </span>
                    <Badge
                      variant={
                        skill.priority === 'CRITICAL'
                          ? 'rose'
                          : skill.priority === 'HIGH'
                          ? 'default'
                          : 'yellow'
                      }
                    >
                      {formatDynamicPriority(skill.priority, tDyn)}
                    </Badge>
                  </div>
                  <div className="text-xs font-semibold text-brand-ink/60">
                    {tSkills('confidenceArtifacts', { pct: Math.round((skill.confidence || 0.8) * 100), count: skill.evidenceCount || 0 })}
                  </div>
                </div>

                {/* Level Comparison */}
                <div className="flex items-center gap-6 md:w-1/3 text-xs font-semibold">
                  <div className="space-y-0.5">
                    <span className="text-brand-ink/60 uppercase text-[10px] block">{tSkills('currentLevelLabel')}</span>
                    <span className="font-display text-lg font-bold text-brand-orange">
                      {skill.currentLevel}
                    </span>
                  </div>
                  <div className="text-brand-ink/40 font-bold">&rarr;</div>
                  <div className="space-y-0.5">
                    <span className="text-brand-ink/60 uppercase text-[10px] block">{tSkills('targetLevelLabel')}</span>
                    <span className="font-display text-lg font-bold text-brand-ink">
                      {skill.requiredLevel}
                    </span>
                  </div>
                  <div className="space-y-0.5 pl-4 border-l border-brand-ink/20">
                    <span className="text-brand-ink/60 uppercase text-[10px] block">{tSkills('gapLabel')}</span>
                    <span className={`font-display text-lg font-bold ${hasGap ? 'text-brand-rose' : 'text-green-700'}`}>
                      {hasGap ? tSkills('stepsCount', { count: skill.gap }) : tSkills('metLabel')}
                    </span>
                  </div>
                </div>

                {/* Action CTA */}
                <div className="md:w-1/3 flex justify-end">
                  {hasGap ? (
                    <Link href={ROUTES.app.learning.roadmap}>
                      <Button variant="primary" size="sm" className="text-xs">
                        {tSkills('closeGapBtn')} &rarr;
                      </Button>
                    </Link>
                  ) : (
                    <span className="text-xs font-bold text-green-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> {tSkills('benchmarkSatisfied')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable Skill Gap Pathway Cards (5-Step Loop) */}
      {gaps.length > 0 && (
        <div className="space-y-6 pt-4">
          <div className="border-b border-brand-ink/20 pb-3">
            <span className="editorial-badge bg-brand-orange text-white text-[10px] mb-1">
              {tSkills('actionablePathsBadge')}
            </span>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-brand-ink">
              {tSkills('remediationHeading')}
            </h2>
            <p className="text-xs sm:text-sm text-brand-ink/75 font-medium mt-1">
              {tSkills('remediationSub')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {gaps.map((gap) => (
              <div
                key={gap.name}
                className="bg-brand-cream border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-brand-ink/20">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
                        {gap.name}
                      </h3>
                      <Badge variant={gap.priority === 'CRITICAL' ? 'rose' : 'default'}>
                        {tSkills('gapTag', { priority: formatDynamicPriority(gap.priority, tDyn) })}
                      </Badge>
                    </div>
                    <div className="text-xs font-semibold text-brand-ink/70 mt-1">
                      {tSkills('currentLevelLabel')}: <strong className="text-brand-orange">{gap.currentLevel}</strong> &bull; {tSkills('targetLevelLabel')}: <strong className="text-brand-ink">{gap.requiredLevel}</strong> &bull; {tSkills('gapSummaryMeta', { gap: gap.gap })}
                    </div>
                  </div>

                  <Link href={ROUTES.app.learning.roadmap}>
                    <Button variant="accent" size="sm" className="whitespace-nowrap">
                      {tSkills('startClosingThisGap')} &rarr;
                    </Button>
                  </Link>
                </div>

                {/* 5-Step Path */}
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-ink/70 block mb-3">
                    {tSkills('yourVerifiedPath')}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="bg-brand-paper border border-brand-ink/30 p-3 space-y-1">
                      <span className="text-[10px] font-mono font-bold text-brand-orange block">{tSkills('step01')}</span>
                      <h4 className="text-xs font-bold text-brand-ink">{tSkills('step01Title')}</h4>
                      <p className="text-[11px] text-brand-ink/70 leading-relaxed">
                        {tSkills('step01Desc', { skill: gap.name })}
                      </p>
                    </div>

                    <div className="bg-brand-paper border border-brand-ink/30 p-3 space-y-1">
                      <span className="text-[10px] font-mono font-bold text-brand-orange block">{tSkills('step02')}</span>
                      <h4 className="text-xs font-bold text-brand-ink">{tSkills('step02Title')}</h4>
                      <p className="text-[11px] text-brand-ink/70 leading-relaxed">
                        {tSkills('step02Desc')}
                      </p>
                    </div>

                    <div className="bg-brand-paper border border-brand-ink/30 p-3 space-y-1">
                      <span className="text-[10px] font-mono font-bold text-brand-orange block">{tSkills('step03')}</span>
                      <h4 className="text-xs font-bold text-brand-ink">{tSkills('step03Title')}</h4>
                      <p className="text-[11px] text-brand-ink/70 leading-relaxed">
                        {tSkills('step03Desc')}
                      </p>
                    </div>

                    <div className="bg-brand-paper border border-brand-ink/30 p-3 space-y-1">
                      <span className="text-[10px] font-mono font-bold text-brand-orange block">{tSkills('step04')}</span>
                      <h4 className="text-xs font-bold text-brand-ink">{tSkills('step04Title')}</h4>
                      <p className="text-[11px] text-brand-ink/70 leading-relaxed">
                        {tSkills('step04Desc')}
                      </p>
                    </div>

                    <div className="bg-brand-paper border border-brand-ink/30 p-3 space-y-1">
                      <span className="text-[10px] font-mono font-bold text-brand-orange block">{tSkills('step05')}</span>
                      <h4 className="text-xs font-bold text-brand-ink">{tSkills('step05Title')}</h4>
                      <p className="text-[11px] text-brand-ink/70 leading-relaxed">
                        {tSkills('step05Desc', { current: gap.currentLevel, target: gap.requiredLevel })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
