'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  CAREER_CATEGORY_FILTERS,
  CareerCategoryFilter,
  PRIMARY_CAREER_ROLES,
} from '@/lib/data/careers-data';
import { savePendingRoleSlug, useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';

export default function PublicCareersAtlasPage() {
  const router = useRouter();
  const { state, setTargetRole } = useCandidateState();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CareerCategoryFilter>('All Roles');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  React.useEffect(() => {
    let isMounted = true;
    async function checkAuth() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (isMounted) setIsAuthenticated(Boolean(user));
      } catch {}
    }
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleStartRole = async (roleSlug: string) => {
    savePendingRoleSlug(roleSlug);
    if (isAuthenticated) {
      await setTargetRole(roleSlug);
      router.push(ROUTES.app.dashboard);
    } else {
      router.push(`${ROUTES.auth.login}?role=${encodeURIComponent(roleSlug)}`);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRIMARY_CAREER_ROLES.filter((r) => {
      const catOk = categoryFilter === 'All Roles' || r.categoryGroup === categoryFilter;
      const queryOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.categoryGroup.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.name.toLowerCase().includes(q)) ||
        r.codingLanguages.some((l) => l.toLowerCase().includes(q));
      return catOk && queryOk;
    });
  }, [query, categoryFilter]);

  return (
    <div className="min-h-screen flex flex-col">
      <EditorialNav />

      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="border-b border-slate-200 pb-6 space-y-2">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#1E293B]">
              5 Industry Categories &bull; 17 Verified Roles
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
              Career Goal Catalog
            </h1>
            <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
              Explore all 17 structured career tracks with calibrated diagnostics, tutorials, practice challenges, ATS checks, and hiring pipelines.
            </p>
          </div>

          {/* Search & 6 Category Pills */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search career roles, skills, or languages..."
                className="w-full h-11 pl-11 pr-4 bg-white border border-slate-300 rounded-xl text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {CAREER_CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    categoryFilter === cat
                      ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                      : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* 17 Minimal Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((role) => {
              const isActive = state.targetCareerSlug === role.slug;
              return (
                <div
                  key={role.slug}
                  className={`p-6 rounded-3xl border-2 flex flex-col justify-between gap-4 transition-all ${
                    isActive
                      ? 'border-[#4F46E5] bg-[#EEF2FF] shadow-sm'
                      : 'border-slate-200 bg-white hover:border-[#4F46E5]/40 shadow-sm'
                  }`}
                >
                  <div className="space-y-3">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-[#475569]">
                      {role.categoryGroup}
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                        {role.title}
                      </h2>
                      <p className="text-xs text-[#475569] mt-1">{role.shortDesc}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {role.requiredSkills.slice(0, 3).map((s) => (
                        <span
                          key={s.name}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white"
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                    <Link
                      href={`/careers/${role.slug}`}
                      className="text-xs font-bold uppercase text-[#475569] hover:text-[#4F46E5]"
                    >
                      Blueprint
                    </Link>
                    <Button
                      variant="accent"
                      size="sm"
                      onClick={() => handleStartRole(role.slug)}
                      className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs"
                    >
                      {isActive ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Selected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          Select Role <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
