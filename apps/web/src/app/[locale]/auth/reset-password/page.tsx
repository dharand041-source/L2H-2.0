'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { isSupabaseConfigured, supabase, SUPABASE_CONFIG_ERROR } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const t = useTranslations('Auth');
  const tCommon = useTranslations('Common');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError(SUPABASE_CONFIG_ERROR);
      return;
    }
    if (password.length < 6) {
      setError(t('errPasswordMin'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('errPasswordMismatch'));
      return;
    }

    setIsSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        setIsSubmitting(false);
        return;
      }
      setSuccess(true);
      setTimeout(() => router.push(ROUTES.auth.login), 1800);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('unexpectedError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col justify-between p-4 sm:p-6 lg:p-8 bg-grid-subtle">
      <div className="max-w-md w-full mx-auto">
        <Link href={ROUTES.auth.login} className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-brand-ink hover:text-brand-orange mb-8">
          <ArrowLeft className="w-4 h-4" /> {t('backToLogin')}
        </Link>

        <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-6">
          <div className="space-y-1">
            <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px]">
              {t('loginBadge')}
            </span>
            <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-brand-ink">
              {t('resetTitle')}
            </h1>
            <p className="text-xs text-brand-ink/70 font-medium">
              {t('resetSubtitle')}
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-brand-rose text-brand-rose text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="p-4 bg-brand-cream border border-brand-orange text-xs text-brand-ink font-medium space-y-2">
              <div className="flex items-center gap-2 font-bold text-brand-orange uppercase">
                <CheckCircle2 className="w-4 h-4" /> {t('passwordUpdated')}
              </div>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                  {t('newPasswordLabel')}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('passwordPlaceholder')}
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
                  placeholder={t('confirmPasswordPlaceholder')}
                  className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
                />
              </div>

              <Button variant="primary" size="md" fullWidth disabled={isSubmitting} type="submit">
                {isSubmitting ? t('updatingPassword') : t('updatePasswordButton')}
              </Button>
            </form>
          )}
        </div>
      </div>

      <footer className="text-center text-[11px] text-brand-ink/60 font-semibold py-4">
        {tCommon('appName')}
      </footer>
    </div>
  );
}
