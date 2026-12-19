'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/lib/routes';
import { EditorialNav } from '@/components/layout/editorial-nav';
import { Button } from '@/components/ui/button';

export default function ContactPage() {
  const t = useTranslations('PublicPages');
  const tAuth = useTranslations('Auth');
  const tCommon = useTranslations('Common');
  const tNav = useTranslations('Navigation');
  const locale = useLocale();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('University / Academic Curriculum Integration');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ id: string; persistedTo: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || tCommon('errorGeneric'));
        return;
      }
      setReceipt({ id: json.id, persistedTo: json.persistedTo });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tCommon('errorGeneric'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-cream text-brand-ink flex flex-col bg-grid-subtle">
      <EditorialNav />

      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-10">
          <div className="border-b-[1.5px] border-brand-ink pb-8 space-y-3">
            <span className="editorial-badge bg-brand-yellow text-brand-ink text-xs">
              {tNav('contact')}
            </span>
            <h1 className="font-display-hero text-brand-ink tracking-tight">
              {t('contactTitle')}
            </h1>
            <p className="text-lg text-brand-ink/80 leading-relaxed font-medium">
              {t('contactSubtitle')}
            </p>
          </div>

          <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 shadow-editorial space-y-6">
            {receipt ? (
              <div className="p-6 bg-brand-cream border border-brand-orange text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-brand-orange mx-auto" />
                <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
                  {t('contactSent')}
                </h3>
                <p className="text-xs font-mono text-brand-ink/75">
                  ID: <strong>{receipt.id}</strong> ({receipt.persistedTo})
                </p>
                <Link href={ROUTES.public.home}>
                  <Button variant="outline" size="sm" className="mt-2">
                    {tCommon('backToHome')}
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 border border-brand-rose text-brand-rose text-xs font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                    {tAuth('fullNameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tAuth('fullNamePlaceholder')}
                    className="w-full p-3 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                    {tAuth('emailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={tAuth('emailPlaceholder')}
                    className="w-full p-3 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                    {tCommon('status')}
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-3 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
                  >
                    <option>University / Academic Curriculum Integration</option>
                    <option>Employer Direct Job Feed Partnership</option>
                    <option>Candidate Assessment Calibration Inquiry</option>
                    <option>Press / Media Inquiries</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                    {t('contactTitle')}
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t('contactSubtitle')}
                    className="w-full p-3 bg-brand-cream border border-brand-ink text-xs font-medium text-brand-ink focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <Button variant="primary" size="md" fullWidth type="submit" disabled={isSubmitting}>
                    {isSubmitting ? tCommon('saving') : tCommon('submit')}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="bg-brand-cream border-t-[1.5px] border-brand-ink py-8 px-4 text-center text-xs font-semibold text-brand-ink/70">
        {tCommon('appName')} &bull; {tNav('contact')}
      </footer>
    </div>
  );
}
