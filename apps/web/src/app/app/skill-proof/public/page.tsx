'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Lock, EyeOff } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { SettingsStore, DEFAULT_PLATFORM_SETTINGS } from '@/lib/settings';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SymbolicBadgeGrid, SymbolicBadgeItem } from '@/components/skill-proof/symbolic-badge-grid';

interface PortfolioShareState {
  share_slug: string;
  visibility: 'PRIVATE' | 'RECRUITER_SHARED' | 'PUBLIC_LINK';
  share_verified_skills: boolean;
  share_projects_achievements: boolean;
  share_contact_info: boolean;
  is_revoked: boolean;
}

export default function PublicSkillProofPage() {
  const { state } = useCandidateState();
  const [allowPublic, setAllowPublic] = useState(DEFAULT_PLATFORM_SETTINGS.allowEmployerSkillReceipts);
  const [r1Badges, setR1Badges] = useState<SymbolicBadgeItem[]>([]);
  const [completedChallenges, setCompletedChallenges] = useState(0);
  const [shareConfig, setShareConfig] = useState<PortfolioShareState>({
    share_slug: '',
    visibility: 'PRIVATE',
    share_verified_skills: true,
    share_projects_achievements: true,
    share_contact_info: false,
    is_revoked: false,
  });
  const [shareStatusMsg, setShareStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const s = SettingsStore.getSettings();
    setAllowPublic(s.allowEmployerSkillReceipts);

    const uid = state.user.id || state.user.email || 'demo-learner';
    fetch(`/api/r1/challenges?portfolio=1&user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (Array.isArray(d.badges)) {
          setR1Badges(d.badges.filter((b: SymbolicBadgeItem) => b.status === 'EARNED'));
        }
        setCompletedChallenges(Number(d.completed_challenges_count || 0));
      })
      .catch(() => {});

    fetch('/api/r4/portfolio/sharing')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.sharing) {
          setShareConfig(d.sharing);
          if (d.sharing.visibility !== 'PRIVATE' && !d.sharing.is_revoked) {
            setAllowPublic(true);
          }
        }
      })
      .catch(() => {});
  }, [state.user.email, state.user.id]);

  const updateSharing = async (patch: Partial<PortfolioShareState>) => {
    setShareStatusMsg(null);
    try {
      const res = await fetch('/api/r4/portfolio/sharing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data?.sharing) {
        setShareConfig(data.sharing);
        setAllowPublic(data.sharing.visibility !== 'PRIVATE' && !data.sharing.is_revoked);
        SettingsStore.saveSettings({
          allowEmployerSkillReceipts: data.sharing.visibility !== 'PRIVATE',
        });
        setShareStatusMsg('Portfolio sharing permissions updated.');
      }
    } catch {
      setShareStatusMsg('Unable to update server sharing permissions.');
    }
  };

  const revokeSharing = async () => {
    setShareStatusMsg(null);
    try {
      const res = await fetch('/api/r4/portfolio/sharing', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data?.sharing) {
        setShareConfig(data.sharing);
        setAllowPublic(false);
        SettingsStore.saveSettings({ allowEmployerSkillReceipts: false });
        setShareStatusMsg('Portfolio access revoked. Recruiter requests are now denied.');
      }
    } catch {
      setShareStatusMsg('Unable to revoke portfolio sharing.');
    }
  };

  const role = getCareerBySlug(state.targetCareerSlug);
  const verifiedSkills = state.skills.filter((s) => s.currentLevel !== 'L0' && (s.evidenceCount || 0) > 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Verified Portfolio
        </Link>
        <Badge variant={allowPublic && !shareConfig.is_revoked ? 'yellow' : 'rose'}>
          {shareConfig.is_revoked
            ? 'Sharing Revoked'
            : shareConfig.visibility !== 'PRIVATE' || allowPublic
            ? `Shared (${shareConfig.visibility})`
            : 'Private Only'}
        </Badge>
      </div>

      {/* Explicit R4 Consent & Revocation Controls */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-ink">
              Controlled Portfolio Visibility (R4)
            </h2>
            <p className="text-[11px] text-brand-ink/70 mt-0.5">
              Private original resumes, applications, and interview prep history are never shared with recruiters.
              {shareConfig.share_slug ? ` Share ID: ${shareConfig.share_slug}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={shareConfig.visibility}
              onChange={(e) =>
                updateSharing({
                  visibility: e.target.value as 'PRIVATE' | 'RECRUITER_SHARED' | 'PUBLIC_LINK',
                })
              }
              className="px-3 py-1.5 bg-brand-cream border border-brand-ink/20 text-xs font-bold text-brand-ink"
              aria-label="Portfolio sharing visibility"
            >
              <option value="PRIVATE">Private (Owner Only)</option>
              <option value="RECRUITER_SHARED">Recruiters Only</option>
              <option value="PUBLIC_LINK">Shared Link</option>
            </select>
            {shareConfig.visibility !== 'PRIVATE' && !shareConfig.is_revoked && (
              <Button variant="outline" size="sm" onClick={revokeSharing}>
                <EyeOff className="w-3.5 h-3.5 mr-1" /> Revoke Access
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-brand-ink/10 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-brand-ink cursor-pointer">
            <input
              type="checkbox"
              checked={shareConfig.share_verified_skills}
              onChange={(e) => updateSharing({ share_verified_skills: e.target.checked })}
            />
            Share Verified Skills &amp; Badges
          </label>
          <label className="inline-flex items-center gap-2 font-semibold text-brand-ink cursor-pointer">
            <input
              type="checkbox"
              checked={shareConfig.share_projects_achievements}
              onChange={(e) => updateSharing({ share_projects_achievements: e.target.checked })}
            />
            Share Projects &amp; Achievements
          </label>
          <label className="inline-flex items-center gap-2 font-semibold text-brand-ink cursor-pointer">
            <input
              type="checkbox"
              checked={shareConfig.share_contact_info}
              onChange={(e) => updateSharing({ share_contact_info: e.target.checked })}
            />
            Explicitly Share Contact Details
          </label>
        </div>

        {shareStatusMsg && <p className="text-[11px] font-bold text-brand-orange">{shareStatusMsg}</p>}
      </Card>

      {!allowPublic ? (
        <Card className="p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-brand-rose mx-auto" />
          <h1 className="font-display text-2xl uppercase text-brand-ink">Public Passport Disabled</h1>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Your privacy preferences restrict public skill receipt sharing. Enable &quot;Disclose Verified Skill Evidence Receipts&quot; in Settings to preview your employer passport.
          </p>
          <Link href={ROUTES.app.settings}>
            <Button variant="primary">Manage Privacy Settings</Button>
          </Link>
        </Card>
      ) : (
        <Card accentBorder="orange" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-ink/15 pb-4">
            <div>
              <span className="editorial-badge bg-brand-orange text-white text-[10px] mb-2">
                <ShieldCheck className="w-3 h-3 mr-1 inline" /> Auditable Skill Passport
              </span>
              <h1 className="font-display text-3xl uppercase text-brand-ink">
                {state.user.name || 'Candidate'}
              </h1>
              <p className="text-xs text-brand-ink/70 font-semibold">
                Target Role: {role?.title || state.targetCareerSlug} &bull; Readiness:{' '}
                {state.assessmentScore !== undefined ? `${state.readinessScore}%` : 'Not Assessed'}
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl text-brand-orange">{r1Badges.length + verifiedSkills.length}</div>
              <div className="text-[10px] font-bold uppercase text-brand-ink/60">Verified Badges &amp; Skills</div>
              <div className="text-[10px] text-brand-ink/60">{completedChallenges} R1 Challenges Passed</div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-ink">
              Symbolic R1 Skill Badges
            </h2>
            <SymbolicBadgeGrid badges={r1Badges} />
          </div>

          {verifiedSkills.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-brand-ink/10">
              {verifiedSkills.map((s) => (
                <div key={s.name} className="p-3 bg-brand-cream border border-brand-ink/25 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase text-brand-ink">{s.name}</div>
                    <div className="text-[11px] text-brand-ink/65">{s.evidenceCount} recorded evidence item(s)</div>
                  </div>
                  <Badge level={s.currentLevel}>{s.currentLevel}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
