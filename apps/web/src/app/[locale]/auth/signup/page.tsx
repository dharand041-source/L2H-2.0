'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { GoogleOAuthButton } from '@/components/auth/google-oauth-button';
import { LanguageSelector } from '@/components/layout/language-selector';
import { isSupabaseConfigured, supabase, SUPABASE_CONFIG_ERROR } from '@/lib/supabase';
import { isValidCareerSlug, savePendingRoleSlug } from '@/lib/data/state-store';
import { readR2WorkflowProgress } from '@/lib/r2/workflow-state';

function SignUpForm() {
  const router = useRouter();
  const t = useTranslations('Auth');
  const searchParams = useSearchParams();
  const urlError = searchParams?.get('error');
  const urlMessage = searchParams?.get('message');
  const roleParam = searchParams?.get('role');

  React.useEffect(() => {
    if (isValidCareerSlug(roleParam)) {
      savePendingRoleSlug(roleParam);
    }
  }, [roleParam]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isEmailSubmitting, setIsEmailSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const isBusy = isEmailSubmitting || isGoogleSubmitting;
  const [error, setError] = useState<string | null>(urlError || null);
  const [message, setMessage] = useState<string | null>(urlMessage || null);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let isMounted = true;
    async function checkExistingAuth() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (isMounted && user) {
          const localStage = readR2WorkflowProgress().currentStage;
          router.replace(localStage === 'completed' ? ROUTES.app.dashboard : ROUTES.onboarding);
        }
      } catch {}
    }
    checkExistingAuth();
    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured()) {
      setError(SUPABASE_CONFIG_ERROR);
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError(t('errNameRequired'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setError(t('errValidEmail'));
      return;
    }

    if (!password || password.length < 6) {
      setError(t('errPasswordMin'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('errPasswordMismatch'));
      return;
    }

    setIsEmailSubmitting(true);

    try {
      const onboardingDest = isValidCareerSlug(roleParam)
        ? `${ROUTES.onboarding}?role=${encodeURIComponent(roleParam)}`
        : ROUTES.onboarding;

      const { data, error: authError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            ...(isValidCareerSlug(roleParam) ? { target_career_slug: roleParam } : {}),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?mode=signup&next=${encodeURIComponent(onboardingDest)}`,
        },
      });

      if (authError) {
        setError(authError.message);
        setIsEmailSubmitting(false);
        return;
      }

      if (data.session) {
        router.push(onboardingDest);
      } else if (data.user && !data.session) {
        setMessage(t('signupSuccess'));
        setIsEmailSubmitting(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('unexpectedError');
      setError(msg);
      setIsEmailSubmitting(false);
    }
  };

  return (
    <div className="bg-brand-paper rounded-3xl border border-slate-900/10 p-8 shadow-editorial space-y-6">
      <div className="space-y-1.5 border-l-4 border-brand-pink pl-4">
        <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px]">
          {t('signupBadge')}
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-ink">
          {t('signupTitle')}
        </h1>
        <p className="text-xs text-brand-ink/70 font-medium">
          {t('signupSubtitle')}
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      <GoogleOAuthButton
        mode="signup"
        nextPath={ROUTES.onboarding}
        disabled={isBusy}
        onLoadingChange={setIsGoogleSubmitting}
        onError={setError}
        onMessage={setMessage}
      />

      <div className="flex items-center gap-3 my-2">
        <div className="h-[1px] bg-brand-ink/20 flex-1" />
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/50">
          {t('orDivider')}
        </span>
        <div className="h-[1px] bg-brand-ink/20 flex-1" />
      </div>

      <form onSubmit={handleSignUp} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
            {t('fullNameLabel')}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('fullNamePlaceholder')}
            className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
            {t('emailLabel')}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('emailPlaceholder')}
            className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
            {t('passwordLabel')}
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
            {t('confirmPasswordLabel')}
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••••••"
            className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
          />
        </div>

        <Button variant="primary" size="md" fullWidth disabled={isBusy} type="submit">
          {isEmailSubmitting ? t('creatingAccount') : t('createAccountButton')}
        </Button>
      </form>

      <div className="pt-4 border-t border-brand-ink/10 text-center text-xs text-brand-ink/70">
        {t('hasAccountPrompt')}{' '}
        <Link href={ROUTES.auth.login} className="font-bold text-brand-orange hover:underline">
          {t('signInLink')}
        </Link>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  const tCommon = useTranslations('Common');
  const tNav = useTranslations('Navigation');

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col justify-between p-4 sm:p-6 lg:p-8 bg-grid-subtle">
      <div className="max-w-md w-full mx-auto">
        <div className="flex items-center justify-between gap-3 mb-8">
          <Link href={ROUTES.public.home} className="flex items-center gap-3 group inline-flex">
            <div className="w-10 h-10 bg-brand-orange border-[1.5px] border-brand-ink flex items-center justify-center font-display text-white text-2xl shadow-editorial group-hover:bg-brand-rose transition-colors">
              L2H
            </div>
            <div className="flex flex-col">
              <span className="font-display text-2xl tracking-tight leading-none text-brand-ink">
                {tCommon('brandShort')}
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/75 mt-0.5">
                {tNav('brandSubtitleGuest')}
              </span>
            </div>
          </Link>
          <LanguageSelector compact />
        </div>

        <Suspense fallback={<div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial text-xs font-bold">{tCommon('loading')}</div>}>
          <SignUpForm />
        </Suspense>
      </div>

      <footer className="text-center text-[11px] text-brand-ink/60 font-semibold py-4">
        {tCommon('appName')}
      </footer>
    </div>
  );
}
