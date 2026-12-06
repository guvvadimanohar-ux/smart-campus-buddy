import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { credentials } from './config';
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Campus storage is unavailable.');
  return createClient(credentials().url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
