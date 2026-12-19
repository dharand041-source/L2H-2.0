'use client';

/**
 * Reusable "Continue with Google" OAuth button.
 *
 * How it works:
 * 1. Validates that Supabase URL + publishable key are configured before leaving the page.
 * 2. Saves the auth intent (sign-in vs sign-up) and post-login destination in short-lived
 *    cookies (`l2h_oauth_mode` and `l2h_oauth_next`) so the callback URL remains exact and query-free.
 * 3. Starts Supabase PKCE Google OAuth pointing to `${window.location.origin}/auth/callback`.
 */
import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { isSupabaseConfigured, supabase, SUPABASE_CONFIG_ERROR } from '@/lib/supabase';
import { ROUTES } from '@/lib/routes';

interface GoogleOAuthButtonProps {
  mode: 'signin' | 'signup';
  nextPath?: string | null;
  disabled?: boolean;
  onLoadingChange?: (loading: boolean) => void;
  onError: (message: string | null) => void;
  onMessage?: (message: string | null) => void;
}

export function isSafeInternalPath(path?: string | null): path is string {
  return Boolean(
    path &&
      path.startsWith('/') &&
      !path.startsWith('//') &&
      !path.includes('\\') &&
      !path.includes('://')
  );
}

function getSafeNextPath(mode: 'signin' | 'signup', nextPath?: string | null): string {
  if (isSafeInternalPath(nextPath)) {
    return nextPath;
  }
  return mode === 'signup' ? ROUTES.onboarding : ROUTES.public.home;
}

export function GoogleOAuthButton({
  mode,
  nextPath,
  disabled = false,
  onLoadingChange,
  onError,
  onMessage,
}: GoogleOAuthButtonProps) {
  const t = useTranslations('Auth');
  const [isLoading, setIsLoading] = useState(false);
  const configured = isSupabaseConfigured();

  const updateLoading = (loading: boolean) => {
    setIsLoading(loading);
    onLoadingChange?.(loading);
  };

  const handleGoogleOAuth = async () => {
    onError(null);
    onMessage?.(null);

    if (!configured) {
      onError(SUPABASE_CONFIG_ERROR);
      return;
    }

    updateLoading(true);

    try {
      const safeNext = getSafeNextPath(mode, nextPath);
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
      // Persist mode and safe destination in short-lived cookies so redirectTo stays an exact
      // query-free URL matching Supabase's strict Redirect URL allowlist.
      document.cookie = `l2h_oauth_mode=${encodeURIComponent(mode)}; Path=/; Max-Age=600; SameSite=Lax${secureFlag}`;
      document.cookie = `l2h_oauth_next=${encodeURIComponent(safeNext)}; Path=/; Max-Age=600; SameSite=Lax${secureFlag}`;

      const callbackUrl = `${window.location.origin}/auth/callback`;

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (oauthError) {
        onError(oauthError.message);
        updateLoading(false);
        return;
      }

      if (!data?.url) {
        onError('Google OAuth did not return an authorization URL. Check your Supabase Google provider settings.');
        updateLoading(false);
      }
    } catch (err: unknown) {
      const fallback =
        mode === 'signup'
          ? 'An unexpected error occurred during Google registration.'
          : 'An unexpected error occurred during Google sign in.';
      onError(err instanceof Error ? err.message : fallback);
      updateLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleGoogleOAuth}
        disabled={disabled || isLoading}
        className="w-full p-3.5 rounded-2xl bg-white border border-slate-900/15 shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5 transition-all flex items-center justify-center gap-3 font-semibold tracking-wide text-xs text-brand-ink disabled:opacity-50"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span>{isLoading ? t('continuingWithGoogle') : t('continueWithGoogle')}</span>
      </button>

      {!configured && (
        <p className="text-[11px] leading-relaxed text-brand-ink/75 bg-amber-50 border border-brand-ink/30 px-3 py-2 font-medium">
          Google OAuth requires your Supabase keys in <code className="font-mono font-bold">apps/web/.env.local</code>{' '}
          (<code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>) and{' '}
          <code className="font-mono">http://localhost:3000/auth/callback</code> added as an allowed redirect URL in
          Supabase Auth.
        </p>
      )}
    </div>
  );
}
