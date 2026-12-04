import { createClient } from './supabase/client';
import { isValidSupabaseConfig, SUPABASE_CONFIG_ERROR } from './supabase/config';

export { SUPABASE_CONFIG_ERROR };

export const isSupabaseConfigured = () => isValidSupabaseConfig();

/**
 * Universal browser and client-side safe Supabase Client.
 */
export const supabase = createClient();
