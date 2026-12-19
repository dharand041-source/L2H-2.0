'use client';

import React, { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Database, Cpu, Briefcase, BookOpen } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { CAREER_ROLES_CATALOG } from '@/lib/data/careers-data';
import { UNIVERSAL_QUESTION_BANK } from '@/lib/assessment';
import { CURATED_LEARNING_RESOURCES } from '@/lib/data/learning-data';
import { OPPORTUNITIES_CATALOG } from '@/lib/data/opportunities-data';
import { ProjectSubmissionsStore } from '@/lib/data/activity-stores';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function AdminDashboardPage() {
  const [authStatus, setAuthStatus] = useState<'LOADING' | 'AUTHORIZED' | 'FORBIDDEN'>('LOADING');
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; activeProvider: string }>({
    configured: false,
    activeProvider: 'checking',
  });
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: string;
      actor_user_id: string;
      actor_role: string;
      action: string;
      module: string;
      result: string;
      created_at: string;
    }>
  >([]);

  useEffect(() => {
    (async () => {
      if (!isSupabaseConfigured()) {
        setAuthStatus('FORBIDDEN');
        return;
      }
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setAuthStatus('FORBIDDEN');
          return;
        }
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        const isAdmin = profile?.role === 'admin';
        setAuthStatus(isAdmin ? 'AUTHORIZED' : 'FORBIDDEN');
        if (isAdmin) {
          fetch('/api/r4/admin/audit-logs?limit=25')
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d && Array.isArray(d.logs)) setAuditLogs(d.logs);
            })
            .catch(() => {});
        }
      } catch {
        setAuthStatus('FORBIDDEN');
      }
    })();

    fetch('/api/coach/chat')
      .then((r) => r.json())
      .then((d) => setAiStatus({ configured: Boolean(d.configured), activeProvider: String(d.activeProvider || 'none') }))
      .catch(() => {});
  }, []);

  if (authStatus === 'LOADING') {
    return (
      <div className="py-20 text-center text-xs font-bold uppercase text-brand-ink/70">
        Verifying Administrator Role Clearance...
      </div>
    );
  }

  if (authStatus === 'FORBIDDEN') {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <Card accentBorder="rose" className="p-8 text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-brand-rose mx-auto" />
          <span className="editorial-badge bg-brand-rose text-white">403 · Admin Access Required</span>
          <h1 className="font-display text-3xl uppercase text-brand-ink">
            Administrator Authorization Required
          </h1>
          <p className="text-xs text-brand-ink/80 leading-relaxed max-w-lg mx-auto">
            Access to platform management, user records, question governance, and audit logs is restricted strictly to authenticated users whose <code className="font-mono">public.profiles.role</code> is set to <code className="font-mono">&apos;admin&apos;</code> in Supabase (migration <code className="font-mono">008</code>).
          </p>
        </Card>
      </div>
    );
  }

  const pendingProjects = ProjectSubmissionsStore.getAll().filter((p) => p.status === 'PENDING_REVIEW');

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="editorial-badge bg-brand-ink text-brand-paper mb-2">
            <ShieldCheck className="w-3 h-3 mr-1 inline" /> Admin Control Plane
          </span>
          <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
            Platform Governance &amp; Health
          </h1>
        </div>
        <Badge variant={aiStatus.configured ? 'yellow' : 'rose'}>
          AI Provider: {aiStatus.activeProvider.toUpperCase()}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card accentBorder="orange">
          <Database className="w-4 h-4 text-brand-orange mb-2" />
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Career Roles</span>
          <div className="font-display text-3xl text-brand-ink">{CAREER_ROLES_CATALOG.length}</div>
        </Card>
        <Card accentBorder="rose">
          <Cpu className="w-4 h-4 text-brand-rose mb-2" />
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Question Bank</span>
          <div className="font-display text-3xl text-brand-ink">{UNIVERSAL_QUESTION_BANK.length}</div>
        </Card>
        <Card accentBorder="yellow">
          <BookOpen className="w-4 h-4 text-brand-yellow mb-2" />
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Open Resources</span>
          <div className="font-display text-3xl text-brand-ink">{CURATED_LEARNING_RESOURCES.length}</div>
        </Card>
        <Card accentBorder="pink">
          <Briefcase className="w-4 h-4 text-brand-pink mb-2" />
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Opportunities</span>
          <div className="font-display text-3xl text-brand-ink">{OPPORTUNITIES_CATALOG.length}</div>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-2xl uppercase text-brand-ink">
          Security Audit Log ({auditLogs.length})
        </h2>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-brand-ink/70">No server security audit events recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 bg-brand-cream border border-brand-ink/20 text-xs flex flex-wrap justify-between items-center gap-2">
                <div>
                  <strong>{log.action}</strong> <span className="font-mono text-brand-ink/60">[{log.module}]</span>
                  <div className="font-mono text-[11px] text-brand-ink/70">
                    actor={log.actor_user_id} ({log.actor_role}) &bull; {new Date(log.created_at).toLocaleString()}
                  </div>
                </div>
                <Badge variant={log.result === 'ALLOWED' ? 'yellow' : 'rose'}>{log.result}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-2xl uppercase text-brand-ink">
          Verification Activity Log ({pendingProjects.length})
        </h2>
        {pendingProjects.length === 0 ? (
          <p className="text-xs text-brand-ink/70">All skill verifications are processed via Assessments and Practice Arena I/O checks.</p>
        ) : (
          pendingProjects.map((p) => (
            <div key={p.id} className="p-3 bg-brand-cream border border-brand-ink/20 text-xs flex justify-between items-center">
              <div>
                <strong>{p.projectTitle}</strong>
                <div className="font-mono text-brand-ink/70">{p.githubUrl}</div>
              </div>
              <Badge variant="yellow">{p.status}</Badge>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
