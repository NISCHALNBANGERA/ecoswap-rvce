import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const placeholders = new Set([
  '',
  'https://your-project-id.supabase.co',
  'your_supabase_anon_key_here',
]);

export const missingSupabaseVars = [
  !supabaseUrl || placeholders.has(supabaseUrl.trim()) ? 'VITE_SUPABASE_URL' : null,
  !supabaseAnonKey || placeholders.has(supabaseAnonKey.trim())
    ? 'VITE_SUPABASE_ANON_KEY'
    : null,
].filter(Boolean);

export const isSupabaseConfigured = missingSupabaseVars.length === 0;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl.trim(), supabaseAnonKey.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
