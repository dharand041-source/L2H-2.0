import Link from 'next/link';

export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="min-h-screen bg-brand-cream text-brand-ink flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-900/10 p-8 text-center space-y-4 shadow-editorial">
          <h1 className="font-display text-3xl font-bold text-brand-ink">404 — Page Not Found</h1>
          <p className="text-sm text-brand-ink/75">
            The requested route does not exist or the language prefix is invalid.
          </p>
          <Link
            href="/en"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-2xl bg-brand-orange text-white text-sm font-semibold"
          >
            Go to Learn-2-Hire Home
          </Link>
        </div>
      </body>
    </html>
  );
}
