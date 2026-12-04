'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, ExternalLink, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { ProjectSubmissionsStore, ProjectSubmissionRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ProjectEvaluationPage() {
  const params = useParams();
  const projectId = (params?.id as string) || 'default';
  const [submission, setSubmission] = useState<ProjectSubmissionRecord | null>(null);

  useEffect(() => {
    setSubmission(ProjectSubmissionsStore.getByProjectId(projectId) || null);
  }, [projectId]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.projects.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Projects
        </Link>
        <span className="text-xs font-mono font-bold text-brand-ink/70 uppercase">Evaluation Ledger</span>
      </div>

      {!submission ? (
        <Card className="p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-brand-orange mx-auto" />
          <h1 className="font-display text-2xl uppercase text-brand-ink">No Submission Found</h1>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Projects are never marked verified or scored before you submit real repository evidence and architectural notes.
          </p>
          <Link href={ROUTES.app.projects.submit(projectId)}>
            <Button variant="primary">Submit Project Deliverables &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <Card accentBorder="orange" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-ink/15 pb-4">
            <div>
              <Badge variant="yellow" className="mb-2">
                <Clock className="w-3 h-3 mr-1 inline" /> {submission.status.replace(/_/g, ' ')}
              </Badge>
              <h1 className="font-display text-3xl uppercase text-brand-ink">{submission.projectTitle}</h1>
              <p className="text-xs text-brand-ink/65 font-mono">
                Submitted {new Date(submission.submittedAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="p-4 bg-amber-50 border border-brand-ink/30 text-xs text-brand-ink leading-relaxed">
            <strong>Verification Integrity Notice:</strong> Submitting a GitHub or deployment URL records your evidence in
            <code className="font-mono mx-1">PENDING_REVIEW</code> state. Learn-2-Hire does not auto-award passing rubric scores solely from a URL submission.
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-3 bg-brand-cream border border-brand-ink/20">
              <span className="font-bold uppercase">GitHub Repository</span>
              <a href={submission.githubUrl} target="_blank" rel="noopener noreferrer" className="font-mono text-brand-orange hover:underline flex items-center gap-1">
                {submission.githubUrl} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            {submission.liveUrl && (
              <div className="flex items-center justify-between p-3 bg-brand-cream border border-brand-ink/20">
                <span className="font-bold uppercase">Live Deployment</span>
                <a href={submission.liveUrl} target="_blank" rel="noopener noreferrer" className="font-mono text-brand-orange hover:underline flex items-center gap-1">
                  {submission.liveUrl} <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-ink/70 mb-2">
              Architectural Notes Submitted
            </h2>
            <p className="text-xs bg-brand-cream border border-brand-ink/20 p-3 leading-relaxed">
              {submission.notes}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-ink/70 mb-2">
              Candidate Checklist ({submission.checklistCompleted.length} Items Confirmed)
            </h2>
            <div className="space-y-1.5">
              {submission.checklistCompleted.map((item) => (
                <div key={item} className="text-xs flex items-center gap-2 text-brand-ink">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
