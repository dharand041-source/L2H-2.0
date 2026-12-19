'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mic, ArrowRight, TrendingUp, BookOpen, Terminal } from 'lucide-react';
import { InterviewHistoryStore, InterviewSessionRecord } from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface BackendSession {
  session_id: string;
  role_slug: string;
  interview_type: string;
  stage_level: string;
  overall_score: number;
  strengths: string[];
  weak_areas: string[];
  recommendations: string[];
  feedback_summary: string;
  created_at: string;
}

export default function InterviewHistoryPage() {
  const { state } = useCandidateState();
  const [localSessions, setLocalSessions] = useState<InterviewSessionRecord[]>([]);
  const [backendSessions, setBackendSessions] = useState<BackendSession[]>([]);

  const learnerUid = state.user.email || state.user.id || 'demo-learner';

  useEffect(() => {
    setLocalSessions(InterviewHistoryStore.getAll());
    fetch(`/api/interview/session?user_id=${encodeURIComponent(learnerUid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.sessions)) {
          setBackendSessions(d.sessions);
        }
      })
      .catch(() => {});
  }, [learnerUid]);

  // Combine FastAPI persisted sessions and local detail sessions cleanly
  const combined = useMemo(() => {
    if (backendSessions.length > 0) {
      return backendSessions.map((b, idx) => {
        const localMatch = localSessions[idx];
        return {
          id: localMatch?.id || b.session_id,
          hasLocalDetail: Boolean(localMatch),
          roleSlug: b.role_slug,
          sessionType: b.interview_type,
          overallScore: b.overall_score,
          strengths: b.strengths || [],
          weakAreas: b.weak_areas || [],
          recommendations: b.recommendations || [],
          summary: b.feedback_summary,
          createdAt: b.created_at,
        };
      });
    }
    return localSessions.map((l) => ({
      id: l.id,
      hasLocalDetail: true,
      roleSlug: l.roleSlug,
      sessionType: l.sessionType,
      overallScore: l.overallScore,
      strengths: l.strengths || [],
      weakAreas: l.improvements || [],
      recommendations: [],
      summary: `${l.responsesCount} question(s) evaluated`,
      createdAt: l.completedAt,
    }));
  }, [backendSessions, localSessions]);

  const stats = useMemo(() => {
    if (combined.length === 0) {
      return { avg: 0, latest: 0, delta: 0 };
    }
    const avg = Math.round(
      combined.reduce((sum, s) => sum + s.overallScore, 0) / combined.length
    );
    const latest = combined[0].overallScore;
    const earliest = combined[combined.length - 1].overallScore;
    return { avg, latest, delta: latest - earliest };
  }, [combined]);

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-900/10">
        <Link
          href={ROUTES.app.interview.home}
          className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5 hover:text-brand-orange"
        >
          <ArrowLeft className="w-4 h-4" /> Interview Prep
        </Link>
        <Badge variant="rose">{combined.length} Recorded Session(s)</Badge>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-brand-ink">
            Interview Performance &amp; History
          </h1>
          <p className="text-sm text-brand-ink/75 mt-1">
            Session scores, improvement trends over time, strengths, and recommended remediation.
          </p>
        </div>
        <Link href={ROUTES.app.interview.mock}>
          <Button variant="primary" size="sm">
            New Mock Interview &rarr;
          </Button>
        </Link>
      </div>

      {/* Performance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Total Sessions
          </span>
          <div className="font-display text-3xl font-bold text-brand-ink">{combined.length}</div>
          <span className="text-xs text-brand-ink/70">Persisted interview rounds</span>
        </Card>
        <Card className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Average Rubric Score
          </span>
          <div className="font-display text-3xl font-bold text-brand-orange">
            {combined.length > 0 ? `${stats.avg}/100` : '—'}
          </div>
          <span className="text-xs text-brand-ink/70">Across all completed rounds</span>
        </Card>
        <Card className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Score Progression
          </span>
          <div className="font-display text-3xl font-bold text-brand-ink flex items-center gap-2">
            {combined.length > 0 ? `${stats.latest}/100` : '—'}
            {combined.length > 1 && (
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  stats.delta >= 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {stats.delta >= 0 ? `+${stats.delta}` : stats.delta} pts
              </span>
            )}
          </div>
          <span className="text-xs text-brand-ink/70">Latest vs earliest session</span>
        </Card>
      </div>

      {/* Visual Progression Bar Trend */}
      {combined.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-orange" />
            <h2 className="font-display text-base font-bold uppercase text-brand-ink">
              Score Trend Over Sessions
            </h2>
          </div>
          <div className="space-y-2">
            {combined
              .slice(0, 8)
              .reverse()
              .map((s, idx) => (
                <div key={`${s.id}-${idx}`} className="flex items-center gap-3 text-xs">
                  <span className="w-24 shrink-0 font-mono text-brand-ink/65 truncate">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-brand-cream border border-slate-900/10 overflow-hidden">
                    <div
                      className="h-full bg-brand-orange rounded-full"
                      style={{ width: `${Math.max(4, Math.min(100, s.overallScore))}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-bold text-brand-ink">{s.overallScore}%</span>
                </div>
              ))}
          </div>
        </Card>
      )}

      {combined.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <Mic className="w-10 h-10 text-brand-rose mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Interview Sessions Yet</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Complete a technical, HR, or behavioral mock interview round to record your performance history here.
          </p>
          <Link href={ROUTES.app.interview.mock}>
            <Button variant="primary">Launch Mock Interview &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {combined.map((s) => (
            <Card key={s.id} accentBorder="rose" className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge variant="rose">{s.sessionType}</Badge>
                    <span className="text-xs font-mono text-brand-ink/60">
                      {new Date(s.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="font-display text-xl uppercase text-brand-ink">
                    {s.roleSlug.replace(/-/g, ' ')} Evaluation
                  </h2>
                  <p className="text-xs text-brand-ink/75">{s.summary}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-display text-3xl text-brand-rose">{s.overallScore}%</span>
                  {s.hasLocalDetail && (
                    <Link href={ROUTES.app.interview.results(s.id)}>
                      <Button variant="outline" size="sm">
                        Scorecard <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>

              {(s.strengths.length > 0 || s.weakAreas.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-900/10 text-xs">
                  <div className="p-3 rounded-xl bg-brand-mint/25 border border-slate-900/10">
                    <strong className="text-emerald-900 block mb-1">Strengths</strong>
                    <ul className="list-disc pl-4 space-y-0.5 text-brand-ink/80">
                      {s.strengths.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-xl bg-brand-blush/35 border border-slate-900/10 space-y-1.5">
                    <strong className="text-brand-rose block">Areas to Improve</strong>
                    <ul className="list-disc pl-4 space-y-0.5 text-brand-ink/80">
                      {s.weakAreas.length > 0 ? (
                        s.weakAreas.map((w, i) => <li key={i}>{w}</li>)
                      ) : (
                        <li>Continue practicing role-specific edge cases.</li>
                      )}
                    </ul>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link href={ROUTES.app.learning.home} className="inline-flex items-center gap-1 font-bold text-brand-orange hover:underline">
                        <BookOpen className="w-3 h-3" /> Learning Hub
                      </Link>
                      <Link href={ROUTES.app.practice.home} className="inline-flex items-center gap-1 font-bold text-brand-ink hover:underline">
                        <Terminal className="w-3 h-3" /> Coding Arena
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
