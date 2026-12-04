import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnv, isValidSupabaseConfig, SUPABASE_CONFIG_ERROR } from './config';

/**
 * Creates a request-scoped Supabase client for Next.js Server Components
 * and Route Handlers, reading and writing session cookies via next/headers.
 */
export function createClient() {
  // Fail fast with a readable message instead of passing undefined values to Supabase.
  if (!isValidSupabaseConfig()) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }

  const cookieStore = cookies();
  const { url: supabaseUrl, key: supabaseKey } = getSupabaseEnv();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Next.js throws when setting cookies inside a read-only Server Component;
          // the middleware handles refreshing cookies on normal page navigations.
        }
      },
    },
  });
}
