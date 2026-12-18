'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Database, Play, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { executeSqlQuery, SqlExecutionResult } from '@/lib/execution/sql-evaluator';
import { useCandidateState } from '@/lib/data/state-store';
import { PracticeHistoryStore } from '@/lib/data/activity-stores';

export default function SQLPracticePage() {
  const { recordPracticeCompletion } = useCandidateState();
  const [query, setQuery] = useState(`SELECT c.id, c.full_name, c.city, a.company, a.match_score
FROM candidates c
JOIN applications a ON c.id = a.candidate_id
WHERE c.readiness_score >= 80
ORDER BY a.match_score DESC
LIMIT 5;`);

  const [result, setResult] = useState<SqlExecutionResult | null>(null);
  const [recorded, setRecorded] = useState(false);

  const handleExecute = async () => {
    const res = executeSqlQuery(query);
    setResult(res);

    if (res.ok && res.rowCount > 0) {
      PracticeHistoryStore.add({
        challengeTitle: 'Candidate Application Match Join Query',
        category: 'SQL',
        skillName: 'SQL & Relational DBs',
        score: 100,
        passed: true,
        details: `${res.rowCount} rows returned in ${res.executionTimeMs}ms`,
      });
      await recordPracticeCompletion('SQL & Relational DBs', 100, {
        challengeTitle: 'SQL Sandbox Query Execution',
        passedTests: 1,
        totalTests: 1,
      });
      setRecorded(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.practice.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Practice Arena
        </Link>
        <Badge variant="yellow">In-Memory SQL Query Evaluator</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-brand-paper border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-4">
          <Badge variant="yellow">Relational Queries</Badge>
          <h1 className="font-display text-2xl font-bold uppercase text-brand-ink">
            Candidate &amp; Application SQL Explorer
          </h1>
          <p className="text-xs text-brand-ink/80 font-medium leading-relaxed">
            Write real <code className="font-mono">SELECT</code>, <code className="font-mono">JOIN</code>, <code className="font-mono">WHERE</code>, <code className="font-mono">GROUP BY</code>, <code className="font-mono">ORDER BY</code>, and <code className="font-mono">LIMIT</code> queries against the in-browser dataset.
          </p>
          <div className="p-3 bg-brand-cream border border-brand-ink/20 text-xs font-mono space-y-1.5">
            <div><strong>candidates</strong> (id, full_name, target_role, readiness_score, city)</div>
            <div><strong>applications</strong> (id, candidate_id, company, status, match_score)</div>
          </div>
          {recorded && (
            <div className="p-3 bg-brand-yellow/25 border border-brand-ink text-xs font-bold text-brand-ink">
              SQL practice completion logged to Practice History &amp; Skill Evidence.
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="border-[1.5px] border-brand-ink bg-brand-ink text-brand-paper shadow-editorial">
            <div className="p-3 bg-brand-cream border-b border-brand-ink flex items-center justify-between text-brand-ink">
              <span className="text-xs font-mono font-bold flex items-center gap-2">
                <Database className="w-4 h-4 text-brand-orange" /> query.sql (Read-Only Sandbox)
              </span>
              <Button variant="accent" size="sm" onClick={handleExecute}>
                <Play className="w-3.5 h-3.5 mr-1.5 inline" /> Run Query
              </Button>
            </div>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={8}
              className="w-full p-4 bg-brand-ink text-brand-paper font-mono text-xs focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {result && (
            <div className="border-[1.5px] border-brand-ink bg-brand-paper p-4 shadow-editorial space-y-3">
              {!result.ok ? (
                <div className="flex items-start gap-2 text-brand-rose text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{result.error}</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-brand-orange font-bold text-xs uppercase">
                    <CheckCircle2 className="w-4 h-4" /> {result.rowCount} Row(s) Returned ({result.executionTimeMs}ms)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono border-collapse border border-brand-ink/30">
                      <thead>
                        <tr className="bg-brand-cream text-brand-ink border-b border-brand-ink/30">
                          {result.columns.map((col) => (
                            <th key={col} className="p-2 text-left">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.rows.map((r, idx) => (
                          <tr key={idx} className="border-b border-brand-ink/10">
                            {result.columns.map((col) => (
                              <td key={col} className="p-2">{String(r[col] ?? 'NULL')}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
