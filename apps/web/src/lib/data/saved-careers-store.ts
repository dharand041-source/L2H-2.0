'use client';

import { useState, useEffect, useCallback } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const STORAGE_KEY = 'l2h_saved_careers_v1';

export function useSavedCareers() {
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedSlugs(parsed);
      }
    } catch {}

    if (!isSupabaseConfigured()) return;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from('saved_careers')
          .select('career_slug')
          .eq('user_id', user.id);
        if (data && data.length > 0) {
          const merged = Array.from(new Set(data.map((d) => d.career_slug)));
          setSavedSlugs(merged);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }
      } catch {}
    })();
  }, []);

  const toggleSaveCareer = useCallback(async (slug: string) => {
    setSavedSlugs((prev) => {
      const exists = prev.includes(slug);
      const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}

      if (isSupabaseConfigured()) {
        (async () => {
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            if (exists) {
              await supabase.from('saved_careers').delete().eq('user_id', user.id).eq('career_slug', slug);
            } else {
              await supabase.from('saved_careers').upsert({ user_id: user.id, career_slug: slug }, { onConflict: 'user_id,career_slug' });
            }
          } catch {}
        })();
      }
      return next;
    });
  }, []);

  return { savedSlugs, toggleSaveCareer, isSaved: (slug: string) => savedSlugs.includes(slug) };
}
