'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { Trophy, ShieldCheck, Lock } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { PracticeHistoryStore, ProjectSubmissionsStore } from '@/lib/data/activity-stores';
import { SettingsStore } from '@/lib/settings';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CountUp } from '@/components/reactbits';

interface CohortEntry {
  id: string;
  name: string;
  readinessScore: number;
  isCurrentUser: boolean;
}

export default function LeaderboardPage() {
  const { state } = useCandidateState();
  const tAcc = useTranslations('Account');
  const [practiceUniquePassed, setPracticeUniquePassed] = useState(0);
  const [roadmapNodesCompleted, setRoadmapNodesCompleted] = useState(0);
  const [projectsCount, setProjectsCount] = useState(0);
  const [isPublicVisible, setIsPublicVisible] = useState(true);
  const [publicPeers, setPublicPeers] = useState<CohortEntry[]>([]);

  useEffect(() => {
    const settings = SettingsStore.getSettings();
    setIsPublicVisible(settings.allowEmployerSkillReceipts);

    // Deduplicate passed challenges so duplicate submissions cannot inflate score
    const uniqueChallenges = new Set(
      PracticeHistoryStore.getAll()
        .filter((a) => a.passed)
        .map((a) => a.challengeTitle.toLowerCase())
    );
    setPracticeUniquePassed(uniqueChallenges.size);

    try {
      const rawNodes = localStorage.getItem(`l2h_completed_nodes_${state.targetCareerSlug}`);
      if (rawNodes) {
        const arr = JSON.parse(rawNodes);
        if (Array.isArray(arr)) setRoadmapNodesCompleted(arr.length);
      }
    } catch {}

    setProjectsCount(ProjectSubmissionsStore.getAll().length);

    if (isSupabaseConfigured()) {
      (async () => {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          const { data } = await supabase
            .from('profiles')
            .select('id, full_name, readiness_score')
            .eq('is_public_profile', true)
            .order('readiness_score', { ascending: false })
            .limit(20);
          if (data) {
            setPublicPeers(
              data.map((p) => ({
                id: p.id,
                name: p.full_name,
                readinessScore: Number(p.readiness_score) || 0,
                isCurrentUser: user?.id === p.id,
              }))
            );
          }
        } catch {}
      })();
    }
  }, [state.targetCareerSlug]);

  const assessmentPoints = state.assessmentScore !== undefined ? Math.round(state.assessmentScore * 4) : 0;
  const practicePoints = Math.min(practiceUniquePassed * 50, 250);
  const roadmapPoints = Math.min(roadmapNodesCompleted * 25, 200);
  const projectPoints = Math.min(projectsCount * 75, 150);
  const totalScore = assessmentPoints + practicePoints + roadmapPoints + projectPoints;

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="editorial-badge bg-brand-yellow text-brand-ink mb-2">
            {tAcc('lbBadge')}
          </span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
            {tAcc('leaderboardTitle')}
          </h1>
          <p className="text-sm sm:text-base text-brand-ink/80 max-w-2xl mt-1">
            {tAcc('lbSubtitle')}
          </p>
        </div>

        <Link href={ROUTES.app.settings}>
          <Button variant="outline" size="sm">
            {isPublicVisible ? tAcc('lbPublicEnabled') : tAcc('lbPublicPrivate')}
          </Button>
        </Link>
      </div>

      {/* Candidate Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card accentBorder="orange">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{tAcc('lbTotalScore')}</span>
          <div className="font-display text-4xl text-brand-orange mt-1"><CountUp to={totalScore} /></div>
          <span className="text-[11px] text-brand-ink/65">{tAcc('lbMaxPts')}</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{tAcc('lbAssessments')}</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{assessmentPoints}</div>
          <span className="text-[11px] text-brand-ink/65">{tAcc('lbUpTo400')}</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{tAcc('lbUniquePractice')}</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{practicePoints}</div>
          <span className="text-[11px] text-brand-ink/65">{tAcc('lbUniquePassedCount', { count: practiceUniquePassed })}</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{tAcc('lbRoadmapNodes')}</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{roadmapPoints}</div>
          <span className="text-[11px] text-brand-ink/65">{tAcc('lbCompletedCount', { count: roadmapNodesCompleted })}</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{tAcc('lbProjects')}</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{projectPoints}</div>
          <span className="text-[11px] text-brand-ink/65">{tAcc('lbSubmittedCount', { count: projectsCount })}</span>
        </Card>
      </div>

      {/* Public Opt-in Standings */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-brand-ink/15 pb-3">
          <h2 className="font-display text-2xl uppercase text-brand-ink flex items-center gap-2">
            <Trophy className="w-5 h-5 text-brand-yellow" /> {tAcc('lbCohortTitle')}
          </h2>
          <Badge variant="default">
            <ShieldCheck className="w-3 h-3 mr-1 inline" /> {tAcc('lbAntiDupActive')}
          </Badge>
        </div>

        {!isPublicVisible && (
          <div className="p-3 bg-brand-cream border border-brand-ink/30 text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 text-brand-rose shrink-0" />
            <span>{tAcc('lbPrivateNotice')}</span>
          </div>
        )}

        {publicPeers.length === 0 ? (
          <div className="p-6 bg-brand-cream border border-brand-ink/20 text-xs text-brand-ink/80 space-y-2">
            <strong>{tAcc('lbLocalStanding', { score: totalScore, readiness: state.readinessScore })}</strong>
            <p>
              {tAcc('lbNoPublicPeers')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-brand-cream border-b border-brand-ink text-left uppercase font-extrabold">
                  <th className="p-3">{tAcc('lbColRank')}</th>
                  <th className="p-3">{tAcc('lbColCandidate')}</th>
                  <th className="p-3">{tAcc('lbColReadiness')}</th>
                </tr>
              </thead>
              <tbody>
                {publicPeers.map((peer, idx) => (
                  <tr
                    key={peer.id}
                    className={`border-b border-brand-ink/15 ${peer.isCurrentUser ? 'bg-brand-yellow/20 font-bold' : ''}`}
                  >
                    <td className="p-3 font-mono">#{idx + 1}</td>
                    <td className="p-3">{peer.name} {peer.isCurrentUser ? tAcc('lbYouTag') : ''}</td>
                    <td className="p-3 font-display text-lg text-brand-orange">{peer.readinessScore}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
