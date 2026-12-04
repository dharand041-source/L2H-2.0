'use client';

import React from 'react';
import { EditorialNav } from '@/components/layout/editorial-nav';

import { useRouter, usePathname } from 'next/navigation';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/routes';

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
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsAuthenticated(false);
      const redirectUrl = `${ROUTES.auth.login}?next=${encodeURIComponent(pathname || ROUTES.app.dashboard)}`;
      window.location.href = redirectUrl;
      return;
    }

    let isMounted = true;

    async function checkAuth() {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!isMounted) return;

        if (error || !user) {
          setIsAuthenticated(false);
          const redirectUrl = `${ROUTES.auth.login}?next=${encodeURIComponent(pathname || ROUTES.app.dashboard)}`;
          window.location.href = redirectUrl;
        } else {
          setIsAuthenticated(true);
        }
      } catch (err) {
        if (!isMounted) return;
        setIsAuthenticated(false);
        window.location.href = ROUTES.auth.login;
      }
    }

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setIsAuthenticated(false);
        window.location.href = ROUTES.auth.login;
      } else if (session?.user) {
        setIsAuthenticated(true);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  // Loading state prevents auth flash
  if (isAuthenticated === null) {
    return (
      <div className="h-screen w-screen bg-brand-cream flex flex-col items-center justify-center p-6 text-brand-ink">
        <div className="flex flex-col items-center space-y-4 max-w-sm text-center">
          <div className="w-9 h-9 border-2 border-brand-ink border-t-brand-orange animate-spin" />
          <div className="space-y-1">
            <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px]">
              ACCOUNT CHECK
            </span>
            <p className="font-display text-lg font-bold tracking-tight uppercase text-brand-ink">
              Signing you in...
            </p>
            <p className="text-xs text-brand-ink/70 font-medium">
              Loading your Learn2Hire workspace and saved progress.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <PortalLayoutInner>{children}</PortalLayoutInner>;
}
