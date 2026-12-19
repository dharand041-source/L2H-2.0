'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { GoogleOAuthButton } from '@/components/auth/google-oauth-button';
import { isSupabaseConfigured, supabase, SUPABASE_CONFIG_ERROR } from '@/lib/supabase';
import { isValidCareerSlug, savePendingRoleSlug } from '@/lib/data/state-store';
import { readR2WorkflowProgress } from '@/lib/r2/workflow-state';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get('error');
  const urlMessage = searchParams.get('message');
  const next = searchParams.get('next');
  const roleParam = searchParams.get('role');

  React.useEffect(() => {
    if (isValidCareerSlug(roleParam)) {
      savePendingRoleSlug(roleParam);
    }
  }, [roleParam]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const isBusy = isEmailLoading || isGoogleLoading;
  const [error, setError] = useState<string | null>(urlError);
  const [message, setMessage] = useState<string | null>(urlMessage);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let isMounted = true;
    async function resolvePostLoginRoute(userId: string): Promise<string> {
      if (next && next !== ROUTES.public.home) return next;
      const localStage = readR2WorkflowProgress().currentStage;
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed, target_career_slug')
          .eq('id', userId)
          .maybeSingle();
        if (profile?.onboarding_completed || localStage === 'completed') {
          return ROUTES.app.dashboard;
        }
      } catch {}
      return localStage === 'completed' ? ROUTES.app.dashboard : ROUTES.onboarding;
    }

    async function checkExistingAuth() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (isMounted && user) {
          const dest = await resolvePostLoginRoute(user.id);
          router.replace(dest);
        }
      } catch {}
    }
    checkExistingAuth();
    return () => {
      isMounted = false;
    };
  }, [router, next]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured()) {
      setError(SUPABASE_CONFIG_ERROR);
      return;
    }

    setIsEmailLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
        setIsEmailLoading(false);
        return;
      }

      if (data.session) {
        if (next && next !== ROUTES.public.home) {
          router.push(next);
          return;
        }
        const localStage = readR2WorkflowProgress().currentStage;
        let onboarded = localStage === 'completed';
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('onboarding_completed')
            .eq('id', data.session.user.id)
            .maybeSingle();
          if (profile?.onboarding_completed) onboarded = true;
        } catch {}
        router.push(onboarded ? ROUTES.app.dashboard : ROUTES.onboarding);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected authentication error occurred.';
      setError(message);
      setIsEmailLoading(false);
    }
  };

  return (
    <div className="bg-brand-paper rounded-3xl border border-slate-900/10 p-8 shadow-editorial space-y-6">
      <div className="space-y-1.5 border-l-4 border-brand-pink pl-4">
        <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px]">
          Candidate Authentication
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-ink">
          Sign In to Your Account
        </h1>
        <p className="text-xs text-brand-ink/70 font-medium">
          Access your verified skill passport, capstone workspaces, and opportunity matches.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-brand-ink text-xs font-semibold flex items-start gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-brand-orange" />
          <span>{message}</span>
        </div>
      )}

      {/* Primary: Continue with Google */}
      <GoogleOAuthButton
        mode="signin"
        nextPath={next}
        disabled={isBusy}
        onLoadingChange={setIsGoogleLoading}
        onError={setError}
        onMessage={setMessage}
      />

      <div className="flex items-center gap-3 my-2">
        <div className="h-[1px] bg-brand-ink/20 flex-1" />
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/50">
          Or Use Email
        </span>
        <div className="h-[1px] bg-brand-ink/20 flex-1" />
      </div>

      {/* Email / Password Form */}
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ink/70">
              Password
            </label>
            <Link
              href={ROUTES.auth.forgotPassword}
              className="text-[10px] font-bold uppercase text-brand-orange hover:underline"
            >
              Forgot?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
          />
        </div>

        <Button variant="primary" size="md" fullWidth disabled={isBusy} type="submit">
          {isEmailLoading ? 'SIGNING IN...' : 'SIGN IN WITH EMAIL →'}
        </Button>
      </form>

      <div className="pt-4 border-t border-brand-ink/10 text-center text-xs text-brand-ink/70">
        Don&apos;t have an account yet?{' '}
        <Link href={ROUTES.auth.signup} className="font-bold text-brand-orange hover:underline">
          Create an Account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col justify-between p-4 sm:p-6 lg:p-8 bg-grid-subtle">
      {/* Brand Header */}
      <div className="max-w-md w-full mx-auto">
        <Link href={ROUTES.public.home} className="flex items-center gap-3 group inline-flex mb-8">
          <div className="w-10 h-10 bg-brand-orange border-[1.5px] border-brand-ink flex items-center justify-center font-display text-white text-2xl shadow-editorial group-hover:bg-brand-rose transition-colors">
            L2H
          </div>
          <div className="flex flex-col">
            <span className="font-display text-2xl tracking-tight leading-none text-brand-ink">
              LEARN-2-HIRE
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/75 mt-0.5">
              Career Operating System
            </span>
          </div>
        </Link>

        <Suspense fallback={<div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial text-xs font-bold">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>

      <footer className="text-center text-[11px] text-brand-ink/60 font-semibold py-4">
        Learn-2-Hire Security &bull; Production Supabase Authentication
      </footer>
    </div>
  );
}
