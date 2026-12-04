'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ProjectSubmissionsStore } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';

const RUBRIC_CHECKLIST = [
  'Public GitHub repository contains source code and README setup instructions',
  'All automated tests or manual verification steps are documented',
  'Architectural trade-offs and security boundaries are explained below',
];

export default function ProjectSubmitPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || 'capstone';
  const { state, updateState } = useCandidateState();

  const [githubUrl, setGithubUrl] = useState(state.activeProject?.githubUrl || '');
  const [liveUrl, setLiveUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleCheck = (item: string) => {
    setCheckedItems((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i.test(githubUrl.trim())) {
      setError('Please provide a valid public GitHub repository URL (https://github.com/owner/repo).');
      return;
    }

    if (notes.trim().length < 50) {
      setError('Please provide an architectural explanation of at least 50 characters.');
      return;
    }

    setIsSubmitting(true);

    try {
      ProjectSubmissionsStore.save({
        projectId: id,
        projectTitle: state.activeProject?.title || `Capstone Project (${id})`,
        roleSlug: state.targetCareerSlug,
        githubUrl: githubUrl.trim(),
        liveUrl: liveUrl.trim() || undefined,
        notes: notes.trim(),
        checklistCompleted: checkedItems,
        status: 'PENDING_REVIEW',
      });

      if (isSupabaseConfigured()) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('project_submissions').upsert(
            {
              user_id: user.id,
              project_id: '70000000-0000-0000-0000-000000000001',
              github_url: githubUrl.trim(),
              live_deployment_url: liveUrl.trim() || null,
              explanation_notes: notes.trim(),
              status: 'PENDING',
              submitted_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,project_id' }
          );
        }
      }

      updateState((prev) => ({
        ...prev,
        stage: 'PROJECT_ACTIVE',
        activeProject: {
          ...prev.activeProject,
          isCompleted: false,
          githubUrl: githubUrl.trim(),
        },
      }));

      router.push(ROUTES.app.projects.evaluation(id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save project submission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.projects.workspace(id)} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Workspace
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">Deliverable Submission</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-4">
        <h1 className="font-display text-4xl uppercase text-brand-ink">
          Submit Project Deliverables
        </h1>
        <p className="text-sm sm:text-base text-brand-ink/80 mt-1">
          Submit your repository, optional live deployment URL, and architectural explanation for rubric review. Submissions enter <code className="font-mono">PENDING_REVIEW</code> and are not auto-verified.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-6">
        {error && (
          <div className="p-3 bg-red-50 border border-brand-rose text-brand-rose text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-extrabold uppercase tracking-widest text-brand-ink/70 mb-2">
            Public GitHub Repository URL *
          </label>
          <input
            type="url"
            required
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/username/project-repo"
            className="w-full p-3 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-extrabold uppercase tracking-widest text-brand-ink/70 mb-2">
            Live Deployment URL (Optional)
          </label>
          <input
            type="url"
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            placeholder="https://your-app.vercel.app"
            className="w-full p-3 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-extrabold uppercase tracking-widest text-brand-ink/70 mb-2">
            Architectural Explanation &amp; Implementation Notes * (min 50 chars)
          </label>
          <textarea
            rows={4}
            required
            minLength={50}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Explain your system architecture, database schema, security controls, and test verification..."
            className="w-full p-3 bg-brand-cream border border-brand-ink text-xs text-brand-ink focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-extrabold uppercase tracking-widest text-brand-ink/70">
            Deliverable Pre-Review Checklist
          </span>
          {RUBRIC_CHECKLIST.map((item) => (
            <label key={item} className="flex items-start gap-2.5 p-2.5 bg-brand-cream border border-brand-ink/20 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={checkedItems.includes(item)}
                onChange={() => toggleCheck(item)}
                className="mt-0.5 accent-brand-orange"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>

        <Button variant="primary" size="lg" fullWidth type="submit" disabled={isSubmitting}>
          <CheckCircle2 className="w-4 h-4 mr-2 inline" />
          {isSubmitting ? 'Recording Submission...' : 'Submit for Rubric Review →'}
        </Button>
      </form>
    </div>
  );
}
