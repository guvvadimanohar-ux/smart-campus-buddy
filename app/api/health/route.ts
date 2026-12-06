import { createClient } from '@supabase/supabase-js';
import { configured, credentials } from '@/lib/supabase/config';
import { adminClient } from '@/lib/supabase/admin';
type Check = 'ready' | 'missing_configuration' | 'invalid_credentials' | 'schema_unavailable' | 'unreachable';
function state(result: {
  error: {
    code?: string;
  } | null;
  status: number;
}): Check {
  if (!result.error) return 'ready';
  if (result.status === 401 || result.status === 403) return 'invalid_credentials';
  if (result.status === 404 || result.error.code === 'PGRST202' || result.error.code === '42P01') return 'schema_unavailable';
  return 'unreachable';
}
export const dynamic = 'force-dynamic';
export async function GET() {
  let catalog: Check = 'missing_configuration',
    storage: Check = 'missing_configuration';
  if (configured()) {
    const {
      url,
      key
    } = credentials();
    const publicClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    const [publicCheck, privateCheck] = await Promise.all([publicClient.rpc('campus_counts').abortSignal(AbortSignal.timeout(5000)), process.env.SUPABASE_SERVICE_ROLE_KEY ? adminClient().from('upload_sessions').select('id', {
      head: true
    }).limit(1).abortSignal(AbortSignal.timeout(5000)) : null]);
    catalog = state(publicCheck);
    if (privateCheck) storage = state(privateCheck);
  }
  const ready = catalog === 'ready' && storage === 'ready';
  return Response.json({
    ready,
    catalog,
    uploadMetadata: storage
  }, {
    status: ready ? 200 : 503,
    headers: {
      'Cache-Control': 'no-store'
    }
  });
}
