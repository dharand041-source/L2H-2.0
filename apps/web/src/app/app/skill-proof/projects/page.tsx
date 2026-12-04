'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, FolderGit2, ExternalLink } from 'lucide-react';
import { ProjectSubmissionsStore, ProjectSubmissionRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SkillProofProjectsPage() {
  const [submissions, setSubmissions] = useState<ProjectSubmissionRecord[]>([]);

  useEffect(() => {
    setSubmissions(ProjectSubmissionsStore.getAll());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Skill Proof Hub
        </Link>
        <Badge variant="yellow">{submissions.length} Submitted</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Project Deliverables Proof</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Real repository deliverables submitted from your Capstone Project workspace.
        </p>
      </div>

      {submissions.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <FolderGit2 className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Project Deliverables Submitted</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Select a capstone project and submit your real GitHub repository URL to record deliverable evidence.
          </p>
          <Link href={ROUTES.app.projects.home}>
            <Button variant="primary">Explore Projects &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <Card key={sub.id} accentBorder="orange" className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="yellow">{sub.status.replace(/_/g, ' ')}</Badge>
                <span className="text-xs font-mono text-brand-ink/60">
                  {new Date(sub.submittedAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="font-display text-2xl uppercase text-brand-ink">{sub.projectTitle}</h2>
              <p className="text-xs text-brand-ink/80">{sub.notes}</p>
              <div className="pt-2 flex gap-4 text-xs font-bold">
                <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" className="text-brand-orange hover:underline flex items-center gap-1">
                  GitHub Repo <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <Link href={ROUTES.app.projects.evaluation(sub.projectId)} className="text-brand-ink hover:text-brand-orange">
                  View Evaluation Status &rarr;
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
