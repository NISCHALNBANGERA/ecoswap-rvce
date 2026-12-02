import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const placeholders = new Set([
  '',
  'https://your-project-id.supabase.co',
  'your_supabase_anon_key_here',
]);

export const missingSupabaseVars = [
  !rawSupabaseUrl || placeholders.has(rawSupabaseUrl) ? 'VITE_SUPABASE_URL' : null,
  !supabaseAnonKey || placeholders.has(supabaseAnonKey)
    ? 'VITE_SUPABASE_ANON_KEY'
    : null,
].filter(Boolean);

export const isSupabaseConfigured = missingSupabaseVars.length === 0;

// Route production browser requests through Vercel Edge (/sb/*) to avoid mobile ISP DNS blocks on *.supabase.co
const shouldUseVercelProxy =
  typeof window !== 'undefined' &&
  import.meta.env.PROD &&
  rawSupabaseUrl.includes('ngcsyzpjxvhnvwtdthfg.supabase.co');

const effectiveSupabaseUrl = shouldUseVercelProxy
  ? `${window.location.origin}/sb`
  : rawSupabaseUrl;

let authStorageKey;
try {
  if (rawSupabaseUrl) {
    const projectRef = new URL(rawSupabaseUrl).hostname.split('.')[0];
    authStorageKey = `sb-${projectRef}-auth-token`;
  }
} catch {
  authStorageKey = undefined;
}

export const supabase = isSupabaseConfigured
  ? createClient(effectiveSupabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        ...(authStorageKey ? { storageKey: authStorageKey } : {}),
      },
    })
  : null;
