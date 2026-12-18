'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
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
            Merit &amp; Evidence Ranking
          </span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
            Student Engagement Leaderboard
          </h1>
          <p className="text-sm sm:text-base text-brand-ink/80 max-w-2xl mt-1">
            Transparent merit scoring based strictly on verified assessments, unique passed practice challenges, roadmap completions, and project submissions—never passive screen time.
          </p>
        </div>

        <Link href={ROUTES.app.settings}>
          <Button variant="outline" size="sm">
            {isPublicVisible ? 'Public Profile: Enabled' : 'Public Profile: Private'}
          </Button>
        </Link>
      </div>

      {/* Candidate Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card accentBorder="orange">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Total Merit Score</span>
          <div className="font-display text-4xl text-brand-orange mt-1"><CountUp to={totalScore} /></div>
          <span className="text-[11px] text-brand-ink/65">Max 1,000 pts</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Assessments</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{assessmentPoints}</div>
          <span className="text-[11px] text-brand-ink/65">Up to 400 pts</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Unique Practice</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{practicePoints}</div>
          <span className="text-[11px] text-brand-ink/65">{practiceUniquePassed} unique passed</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Roadmap Nodes</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{roadmapPoints}</div>
          <span className="text-[11px] text-brand-ink/65">{roadmapNodesCompleted} completed</span>
        </Card>
        <Card>
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Projects</span>
          <div className="font-display text-3xl text-brand-ink mt-1">{projectPoints}</div>
          <span className="text-[11px] text-brand-ink/65">{projectsCount} submitted</span>
        </Card>
      </div>

      {/* Public Opt-in Standings */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-brand-ink/15 pb-3">
          <h2 className="font-display text-2xl uppercase text-brand-ink flex items-center gap-2">
            <Trophy className="w-5 h-5 text-brand-yellow" /> Verified Public Cohort Standings
          </h2>
          <Badge variant="default">
            <ShieldCheck className="w-3 h-3 mr-1 inline" /> Anti-Duplicate Guard Active
          </Badge>
        </div>

        {!isPublicVisible && (
          <div className="p-3 bg-brand-cream border border-brand-ink/30 text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 text-brand-rose shrink-0" />
            <span>Your visibility is currently set to private. Only candidates who opt into public profiles appear in shared cohort rankings.</span>
          </div>
        )}

        {publicPeers.length === 0 ? (
          <div className="p-6 bg-brand-cream border border-brand-ink/20 text-xs text-brand-ink/80 space-y-2">
            <strong>Your Current Local Standing: {totalScore} pts ({state.readinessScore}% Readiness)</strong>
            <p>
              No other opted-in public cohort profiles were returned from Supabase yet. Learn2Hire never invents synthetic leaderboard competitors.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-brand-cream border-b border-brand-ink text-left uppercase font-extrabold">
                  <th className="p-3">Rank</th>
                  <th className="p-3">Candidate</th>
                  <th className="p-3">Calibrated Readiness</th>
                </tr>
              </thead>
              <tbody>
                {publicPeers.map((peer, idx) => (
                  <tr
                    key={peer.id}
                    className={`border-b border-brand-ink/15 ${peer.isCurrentUser ? 'bg-brand-yellow/20 font-bold' : ''}`}
                  >
                    <td className="p-3 font-mono">#{idx + 1}</td>
                    <td className="p-3">{peer.name} {peer.isCurrentUser ? '(You)' : ''}</td>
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
