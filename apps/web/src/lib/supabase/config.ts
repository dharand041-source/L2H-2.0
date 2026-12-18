/**
 * Central Supabase configuration helpers shared by the browser client,
 * server client, middleware, and OAuth routes.
 */

// Known placeholder values that indicate a real Supabase project has not been connected yet.
export const PLACEHOLDER_SUPABASE_URLS = new Set([
  'https://placeholder.supabase.co',
  'https://l2h-prod.supabase.co',
  'https://your-project-ref.supabase.co',
]);

export const PLACEHOLDER_SUPABASE_KEYS = new Set([
  'placeholder-anon-key',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.fake',
]);

// User-friendly message shown if someone attempts to sign in before environment keys are set.
export const SUPABASE_CONFIG_ERROR =
  'Sign-in is not ready yet because Supabase settings are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to apps/web/.env.local and restart the app.';

/**
 * Reads public Supabase environment variables using static property names
 * so Next.js can inline them safely into browser bundles.
 */
export function getSupabaseEnv() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  return { url, key };
}

/**
 * Checks that both the Supabase URL and public key are present,
 * not placeholder values, and formatted as a valid http(s) URL.
 */
export function isValidSupabaseConfig(): boolean {
  const { url, key } = getSupabaseEnv();
  if (!url || !key) return false;
  if (PLACEHOLDER_SUPABASE_URLS.has(url) || PLACEHOLDER_SUPABASE_KEYS.has(key)) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
