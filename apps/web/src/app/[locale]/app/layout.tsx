'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/routes';

const PREFETCH_ROUTES = [
  ROUTES.app.dashboard,
  ROUTES.app.analytics.home,
  ROUTES.app.resume.home,
  ROUTES.app.career.recommended,
  ROUTES.app.skills.analysis,
  ROUTES.app.learning.roadmap,
  ROUTES.app.learning.home,
  ROUTES.app.practice.home,
  ROUTES.app.skillProof.home,
  ROUTES.app.interview.home,
  ROUTES.app.interview.history,
  ROUTES.app.resume.jobMatch,
  ROUTES.app.opportunities.jobs,
  ROUTES.app.opportunities.internships,
  ROUTES.app.opportunities.saved,
  ROUTES.app.applications.home,
  ROUTES.app.profile,
];

function PortalLayoutInner({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col">
      <EditorialNav />

      <main className="flex-1 p-3 sm:p-5 md:p-6 lg:p-8 pb-8">
        <div className="max-w-7xl mx-auto min-w-0">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const tCommon = useTranslations('Common');
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const currentPath =
      typeof window !== 'undefined' ? window.location.pathname : ROUTES.app.dashboard;

    if (!isSupabaseConfigured()) {
      setIsAuthenticated(false);
      router.replace(`${ROUTES.auth.login}?next=${encodeURIComponent(currentPath)}`);
      return;
    }

    let isMounted = true;
    let prefetchStarted = false;
    const timers: number[] = [];

    const scheduleBackgroundPrefetch = () => {
      if (prefetchStarted || !isMounted) return;
      prefetchStarted = true;
      const startDelay = 1200;
      const stepDelay = 300;
      PREFETCH_ROUTES.forEach((route, idx) => {
        const id = window.setTimeout(() => {
          if (!isMounted) return;
          try {
            router.prefetch(route);
          } catch {}
        }, startDelay + idx * stepDelay);
        timers.push(id);
      });
    };

    async function checkAuthFast() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (session?.user) {
          setIsAuthenticated(true);
          scheduleBackgroundPrefetch();
          return;
        }

        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (!isMounted) return;

        if (error || !user) {
          setIsAuthenticated(false);
          router.replace(`${ROUTES.auth.login}?next=${encodeURIComponent(currentPath)}`);
        } else {
          setIsAuthenticated(true);
          scheduleBackgroundPrefetch();
        }
      } catch {
        if (!isMounted) return;
        setIsAuthenticated(false);
        router.replace(ROUTES.auth.login);
      }
    }

    checkAuthFast();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setIsAuthenticated(false);
        router.replace(ROUTES.auth.login);
      } else if (session?.user) {
        setIsAuthenticated(true);
        scheduleBackgroundPrefetch();
      }
    });

    return () => {
      isMounted = false;
      timers.forEach((id) => window.clearTimeout(id));
      subscription.unsubscribe();
    };
  }, [router]);

  if (isAuthenticated === null) {
    return (
      <div className="h-screen w-screen bg-brand-cream flex flex-col items-center justify-center p-6 text-brand-ink">
        <div className="flex flex-col items-center space-y-4 max-w-sm text-center">
          <div className="w-9 h-9 border-2 border-brand-ink border-t-brand-orange animate-spin" />
          <p className="font-display text-lg font-bold tracking-tight uppercase text-brand-ink">
            {tCommon('loadingWorkspace')}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <PortalLayoutInner>{children}</PortalLayoutInner>;
}
