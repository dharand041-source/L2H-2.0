'use client';

import { Link } from '@/i18n/navigation';
import React, { useState } from 'react';
import { useTranslations } from 'next-intl';

import {
  Award,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/lib/routes';

export interface SymbolicBadgeItem {
  badge_id: string;
  verified_skill: string;
  role_slug: string;
  challenge_id: string;
  badge_title: string;
  status: string;
  evidence_reference: string;
  award_date: string;
}

function getBadgeVisual(skill: string, roleSlug: string) {
  const s = (skill || '').toLowerCase();
  if (s.includes('sql') || s.includes('query') || s.includes('database')) {
    return { Icon: Database, tint: 'bg-[#A7F3D0]/65 text-[#065F46] border-[#10B981]/30' };
  }
  if (s.includes('machine') || s.includes('ml') || s.includes('ai') || s.includes('vector') || s.includes('model')) {
    return { Icon: Cpu, tint: 'bg-[#FBCFE8]/70 text-[#9D174D] border-[#EC4899]/30' };
  }
  if (s.includes('data') || s.includes('clean') || s.includes('filter') || s.includes('agg')) {
    return { Icon: Layers, tint: 'bg-[#FDE68A]/70 text-[#92400E] border-[#F59E0B]/30' };
  }
  if (s.includes('python') || s.includes('loop') || s.includes('function') || roleSlug === 'python-developer') {
    return { Icon: Code2, tint: 'bg-[#EEF2FF] text-[#4F46E5] border-[#4F46E5]/30' };
  }
  if (s.includes('string') || s.includes('dict') || s.includes('list') || s.includes('problem')) {
    return { Icon: Terminal, tint: 'bg-[#EAEAFB] text-[#1E293B] border-slate-900/15' };
  }
  return { Icon: Award, tint: 'bg-[#FDE68A]/65 text-[#1E293B] border-slate-900/15' };
}

export const SymbolicBadgeGrid: React.FC<{
  badges: SymbolicBadgeItem[];
  emptyMessage?: string;
}> = ({ badges, emptyMessage }) => {
  const [selected, setSelected] = useState<SymbolicBadgeItem | null>(null);
  const tSkills = useTranslations('Skills');
  const tComp = useTranslations('Components');

  if (!badges || badges.length === 0) {
    return (
      <div className="p-5 rounded-2xl bg-brand-cream/70 border border-slate-900/10 text-xs text-brand-ink/75 flex flex-wrap items-center justify-between gap-3">
        <span>
          {emptyMessage || tSkills('noBadges')}
        </span>
        <Link href={ROUTES.app.practice.home} className="font-bold text-brand-orange hover:underline">
          {tSkills('openArena')} &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {badges.map((b) => {
          const { Icon, tint } = getBadgeVisual(b.verified_skill, b.role_slug);
          const isSelected = selected?.badge_id === b.badge_id;
          return (
            <button
              key={b.badge_id}
              type="button"
              onClick={() => setSelected(isSelected ? null : b)}
              title={`${b.badge_title} · ${b.verified_skill} (${b.award_date.slice(0, 10)})`}
              aria-pressed={isSelected}
              className={`group flex flex-col items-center justify-center w-24 p-2.5 rounded-2xl border transition-all text-center ${
                isSelected
                  ? 'bg-white border-brand-orange ring-2 ring-brand-orange/30 shadow-editorial -translate-y-0.5'
                  : 'bg-white/90 border-slate-900/10 shadow-editorial-sm hover:border-brand-orange/50 hover:-translate-y-0.5'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-1.5 transition-transform group-hover:scale-105 ${tint}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-brand-ink leading-tight line-clamp-2">
                {b.verified_skill}
              </span>
              <span className="mt-1 inline-flex items-center gap-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="w-2.5 h-2.5" /> R1
              </span>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="p-4 rounded-2xl bg-brand-cream/80 border border-slate-900/15 shadow-editorial-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs animate-in fade-in">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-brand-orange" />
              <span className="font-bold text-sm text-brand-ink">{selected.badge_title}</span>
              <Badge variant="orange">{selected.status}</Badge>
            </div>
            <div className="text-brand-ink/80">
              {tComp('verifiedSkillLabel')} <strong>{selected.verified_skill}</strong> &bull; {tComp('pathwayLabel')}{' '}
              <code>{selected.role_slug}</code> &bull; {tComp('challengeLabel')} <code>{selected.challenge_id}</code> &bull; {tComp('awardedLabel')}{' '}
              {selected.award_date.slice(0, 10)}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={selected.evidence_reference || ROUTES.app.skillProof.home}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-orange text-white font-bold hover:opacity-95"
            >
              {tComp('inspectSubmission')} <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="p-1.5 rounded-xl bg-white border border-slate-900/10 text-brand-ink/60 hover:text-brand-ink"
              aria-label={tComp('closeBadgeAria')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
