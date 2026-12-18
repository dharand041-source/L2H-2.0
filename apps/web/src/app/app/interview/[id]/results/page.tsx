'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Mic, CheckCircle2, AlertCircle } from 'lucide-react';
import { InterviewHistoryStore, InterviewSessionRecord } from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function InterviewResultsPage() {
  const params = useParams();
  const id = (params?.id as string) || '';
  const { state } = useCandidateState();
  const [session, setSession] = useState<InterviewSessionRecord | null>(null);

  useEffect(() => {
    setSession(InterviewHistoryStore.getById(id) || InterviewHistoryStore.getAll()[0] || null);
  }, [id]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.interview.history} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Interview History
        </Link>
        <span className="text-xs font-mono font-bold text-brand-rose uppercase">Session Evaluation</span>
      </div>

      {!session && !state.interviewScore ? (
        <Card className="p-8 text-center space-y-4">
          <Mic className="w-10 h-10 text-brand-rose mx-auto" />
          <h1 className="font-display text-2xl uppercase text-brand-ink">No Interview Session Recorded</h1>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Complete a mock interview round to view structured strengths, improvements, and scorecards.
          </p>
          <Link href={ROUTES.app.interview.mock}>
            <Button variant="primary">Launch Mock Interview</Button>
          </Link>
        </Card>
      ) : (
        <Card accentBorder="rose" className="space-y-6">
          <div className="flex items-center justify-between border-b border-brand-ink/15 pb-4">
            <div>
              <Badge variant="rose" className="mb-2">{session?.sessionType || 'MOCK INTERVIEW'}</Badge>
              <h1 className="font-display text-3xl uppercase text-brand-ink">
                Interview Scorecard
              </h1>
              <p className="text-xs text-brand-ink/65">
                {session ? `Completed ${new Date(session.completedAt).toLocaleString()} · ${session.responsesCount} responses` : 'Latest calibrated mock session'}
              </p>
            </div>
            <div className="font-display text-4xl text-brand-rose">
              {session?.overallScore ?? state.interviewScore}%
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-brand-cream border border-brand-ink/20 space-y-2">
              <h2 className="text-xs font-extrabold uppercase text-brand-ink flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-orange" /> Observed Strengths
              </h2>
              <ul className="text-xs text-brand-ink/80 space-y-1 list-disc pl-4">
                {(session?.strengths || ['Completed structured mock responses']).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 bg-brand-cream border border-brand-ink/20 space-y-2">
              <h2 className="text-xs font-extrabold uppercase text-brand-ink flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-brand-rose" /> Focus Areas
              </h2>
              <ul className="text-xs text-brand-ink/80 space-y-1 list-disc pl-4">
                {(session?.improvements || ['Practice deeper system trade-off explanations']).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-brand-ink/65 border-t border-brand-ink/15 pt-3">
            Note: Automated interview evaluations are preparatory aids and are distinct from verified human employer interviews.
          </p>
        </Card>
      )}
    </div>
  );
}
