import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured, missingSupabaseVars } from '../lib/supabaseClient';

export default function SupabaseSetupBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="setup-banner" role="alert">
      <div className="setup-banner-inner">
        <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Supabase Backend Not Connected:</strong> Add{' '}
          <code>{missingSupabaseVars.join(', ')}</code> to your local <code>.env</code> (or Vercel Project Environment Variables) and run{' '}
          <code>supabase/schema.sql</code> in Supabase SQL Editor.
        </div>
      </div>
    </div>
  );
}
