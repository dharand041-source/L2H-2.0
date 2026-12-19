'use client';

import { useTranslations } from 'next-intl';
import { formatDynamicPriority } from '@/i18n/dynamic-labels';
import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';

import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import {
  InterviewHistoryStore,
  PracticeHistoryStore,
  ProjectSubmissionsStore,
} from '@/lib/data/activity-stores';
import { ResumeStore } from '@/lib/resume';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const SECTION_KEYS: Record<string, { titleKey: string; subtitleKey: string }> = {
  skills: { titleKey: 'secSkillsTitle', subtitleKey: 'secSkillsSubtitle' },
  assessments: { titleKey: 'secAssessmentsTitle', subtitleKey: 'secAssessmentsSubtitle' },
  learning: { titleKey: 'secLearningTitle', subtitleKey: 'secLearningSubtitle' },
  practice: { titleKey: 'secPracticeTitle', subtitleKey: 'secPracticeSubtitle' },
  projects: { titleKey: 'secProjectsTitle', subtitleKey: 'secProjectsSubtitle' },
  interviews: { titleKey: 'secInterviewsTitle', subtitleKey: 'secInterviewsSubtitle' },
  applications: { titleKey: 'secApplicationsTitle', subtitleKey: 'secApplicationsSubtitle' },
};

export default function AnalyticsSectionPage() {
  const t = useTranslations('Analytics');
  const tDyn = useTranslations('Dynamic');
  const params = useParams();
  const section = (params?.section as string) || 'skills';
  const sectionMetaKeys = SECTION_KEYS[section];
  const meta = sectionMetaKeys
    ? { title: t(sectionMetaKeys.titleKey), subtitle: t(sectionMetaKeys.subtitleKey) }
    : {
        title: t('defaultSectionTitle', { section: section.toUpperCase() }),
        subtitle: t('defaultSectionSubtitle'),
      };

  const { state } = useCandidateState();
  const [practiceCount, setPracticeCount] = useState(0);
  const [projectCount, setProjectCount] = useState(0);
  const [interviewCount, setInterviewCount] = useState(0);
  const [resumeCount, setResumeCount] = useState(0);

  useEffect(() => {
    setPracticeCount(PracticeHistoryStore.getAll().length);
    setProjectCount(ProjectSubmissionsStore.getAll().length);
    setInterviewCount(InterviewHistoryStore.getAll().length);
    setResumeCount(ResumeStore.getVersions().length);
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.analytics.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {t('analyticsCockpitBack')}
        </Link>
        <Badge variant="yellow">{section.toUpperCase()}</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">{meta.title}</h1>
        <p className="text-sm text-brand-ink/80 mt-1">{meta.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card accentBorder="orange">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('cardReadiness')}</span>
          <div className="font-display text-3xl text-brand-orange mt-1">
            {state.assessmentScore !== undefined ? `${state.readinessScore}%` : t('notAssessedBadge')}
          </div>
        </Card>
        <Card accentBorder="yellow">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('cardPracticeAttempts')}</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{practiceCount}</div>
        </Card>
        <Card accentBorder="rose">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('cardProjectSubmissions')}</span>
          <div className="font-display text-3xl text-brand-rose mt-1">{projectCount}</div>
        </Card>
        <Card accentBorder="pink">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('cardInterviewsResumes')}</span>
          <div className="font-display text-3xl text-brand-ink mt-1">
            {interviewCount} / {resumeCount}
          </div>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-2xl uppercase text-brand-ink">{t('skillMatrixSnapshot')}</h2>
        <div className="space-y-2">
          {state.skills.map((skill) => (
            <div key={skill.name} className="p-3 bg-brand-cream border border-brand-ink/20 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-brand-ink">{skill.name}</span>
                <span className="text-brand-ink/65 ml-2">
                  {t('currentToTarget', { current: skill.currentLevel, target: skill.requiredLevel })}
                </span>
              </div>
              <Badge variant={skill.gap === 0 ? 'yellow' : skill.priority === 'CRITICAL' ? 'rose' : 'default'}>
                {skill.gap === 0
                  ? t('satisfiedBadge')
                  : t('gapPriorityBadge', {
                      gap: skill.gap,
                      priority: formatDynamicPriority(skill.priority, tDyn),
                    })}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
