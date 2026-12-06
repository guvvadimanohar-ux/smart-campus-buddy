import { adminClient } from '@/lib/supabase/admin';
import { failure } from './response';
export async function rateLimit(bucket: string, maximum: number) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return failure('Campus services are unavailable.', 503);
  const {
    data,
    error
  } = await adminClient().rpc('allow_request', {
    bucket_key: bucket,
    maximum
  });
  if (error) return failure('Campus services are unavailable. Please try again later.', 503);
  if (data !== true) return Response.json({
    error: 'Please retry in a minute.'
  }, {
    status: 429,
    headers: {
      'Retry-After': '60'
    }
  });
  return null;
}
