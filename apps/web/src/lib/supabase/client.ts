/**
 * Browser Supabase client factory.
 *
 * Used by Client Components ("use client") to sign in users, read/write personal
 * tables protected by Row-Level Security (RLS), and manage OAuth redirects.
 * Reads only public NEXT_PUBLIC_SUPABASE_* values via getSupabaseEnv().
 */
import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnv, isValidSupabaseConfig } from './config';

export function createClient() {
  const { url, key } = getSupabaseEnv();
  const configured = isValidSupabaseConfig();

  // Keep valid placeholder syntax only so public pages can mount cleanly when env vars are unset.
  // Auth actions guard on isSupabaseConfigured() before calling Supabase endpoints.
  const supabaseUrl = configured ? url : 'https://placeholder.supabase.co';
  const supabaseKey = configured ? key : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.fake';

  return createBrowserClient(supabaseUrl, supabaseKey);
}
