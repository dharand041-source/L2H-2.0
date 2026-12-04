'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mic, ArrowRight } from 'lucide-react';
import { InterviewHistoryStore, InterviewSessionRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function InterviewHistoryPage() {
  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);

  useEffect(() => {
    setSessions(InterviewHistoryStore.getAll());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.interview.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Interview Simulator
        </Link>
        <Badge variant="rose">{sessions.length} Completed Session(s)</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Interview Session History</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Recorded mock interview rounds and detailed scorecards.
        </p>
      </div>

      {sessions.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <Mic className="w-10 h-10 text-brand-rose mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Interview Sessions Yet</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Complete a technical, HR, or behavioral mock interview round to record your scorecard here.
          </p>
          <Link href={ROUTES.app.interview.mock}>
            <Button variant="primary">Launch Mock Interview &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => (
            <Card key={s.id} accentBorder="rose" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="rose">{s.sessionType}</Badge>
                  <span className="text-xs font-mono text-brand-ink/60">
                    {new Date(s.completedAt).toLocaleString()}
                  </span>
                </div>
                <h2 className="font-display text-xl uppercase text-brand-ink">
                  {s.roleSlug.replace(/-/g, ' ')} Mock Evaluation
                </h2>
                <p className="text-xs text-brand-ink/75">
                  {s.strengths[0] || 'Completed mock response'}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="font-display text-3xl text-brand-rose">{s.overallScore}%</span>
                <Link href={ROUTES.app.interview.results(s.id)}>
                  <Button variant="outline" size="sm">
                    Results <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
