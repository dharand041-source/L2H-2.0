import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import '../../styles/globals.css';
import { NavigationProgressShower } from '@/components/layout/navigation-progress';
import { routing } from '@/i18n/routing';
import { isSupportedLocale } from '@/i18n/locale-utils';

export const metadata: Metadata = {
  title: 'Learn-2-Hire | End-to-End Career Development & Employment Platform',
  description:
    'Discover career requirements, take baseline assessments, bridge skill gaps with open curricula, build verified projects, prepare for company interview patterns, and apply directly to matching opportunities.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: '/favicon.svg',
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'Learn-2-Hire | Learn. Prove. Get Hired.',
    description: 'The end-to-end career intelligence and employment ecosystem.',
    type: 'website',
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages({ locale });

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className="min-h-screen bg-brand-cream text-brand-ink selection:bg-brand-orange selection:text-white"
        suppressHydrationWarning
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <NavigationProgressShower />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
