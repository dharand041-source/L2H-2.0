'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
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

const SECTION_META: Record<string, { title: string; subtitle: string }> = {
  skills: { title: 'Skill Progression Analytics', subtitle: 'Calibrated L0–L5 competency levels and gap velocity.' },
  assessments: { title: 'Assessment Telemetry', subtitle: 'Diagnostic baseline scores and unique question coverage.' },
  learning: { title: 'Learning & Roadmap Velocity', subtitle: 'Curriculum milestone completion for your target role.' },
  practice: { title: 'Practice Arena Analytics', subtitle: 'Recorded coding, SQL, and role challenge attempts.' },
  projects: { title: 'Project Evidence Telemetry', subtitle: 'Submitted repositories and review states.' },
  interviews: { title: 'Interview Readiness Analytics', subtitle: 'Mock interview scores and recorded sessions.' },
  applications: { title: 'Application Conversion Funnel', subtitle: 'Real application statuses across your tracker pipeline.' },
};

export default function AnalyticsSectionPage() {
  const params = useParams();
  const section = (params?.section as string) || 'skills';
  const meta = SECTION_META[section] || {
    title: `${section.toUpperCase()} Analytics`,
    subtitle: 'Candidate telemetry derived from recorded platform activity.',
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
          <ArrowLeft className="w-4 h-4" /> Analytics Cockpit
        </Link>
        <Badge variant="yellow">{section.toUpperCase()}</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">{meta.title}</h1>
        <p className="text-sm text-brand-ink/80 mt-1">{meta.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card accentBorder="orange">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Readiness</span>
          <div className="font-display text-3xl text-brand-orange mt-1">
            {state.assessmentScore !== undefined ? `${state.readinessScore}%` : 'NOT ASSESSED'}
          </div>
        </Card>
        <Card accentBorder="yellow">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Practice Attempts</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{practiceCount}</div>
        </Card>
        <Card accentBorder="rose">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Project Submissions</span>
          <div className="font-display text-3xl text-brand-rose mt-1">{projectCount}</div>
        </Card>
        <Card accentBorder="pink">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Interviews / Resumes</span>
          <div className="font-display text-3xl text-brand-ink mt-1">
            {interviewCount} / {resumeCount}
          </div>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-2xl uppercase text-brand-ink">Skill Matrix Snapshot</h2>
        <div className="space-y-2">
          {state.skills.map((skill) => (
            <div key={skill.name} className="p-3 bg-brand-cream border border-brand-ink/20 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-brand-ink">{skill.name}</span>
                <span className="text-brand-ink/65 ml-2">
                  Current {skill.currentLevel} &rarr; Target {skill.requiredLevel}
                </span>
              </div>
              <Badge variant={skill.gap === 0 ? 'yellow' : skill.priority === 'CRITICAL' ? 'rose' : 'default'}>
                {skill.gap === 0 ? 'SATISFIED' : `GAP ${skill.gap} (${skill.priority})`}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
