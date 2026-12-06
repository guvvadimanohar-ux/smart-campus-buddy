import { viewer } from '@/lib/db/session';
import { createClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
export async function GET(_: Request, ctx: {
  params: Promise<{
    id: string;
  }>;
}) {
  if (!(await viewer())) return new Response(null, {
    status: 401
  });
  const {
    data, error: lookupError
  } = await (await createClient()).from('documents').select('source').eq('active', true).eq('state', 'ready').eq('id', (await ctx.params).id).maybeSingle();
  if (lookupError) return new Response(null, { status: 503 });
  if (!data) return new Response(null, {
    status: 404
  });
  const {
    data: link,
    error
  } = await adminClient().storage.from('campus-documents').createSignedUrl(data.source, 60);
  return error ? new Response(null, {
    status: 503
  }) : new Response(null, {
    status: 303,
    headers: {
      Location: link.signedUrl,
      'Cache-Control': 'private, no-store'
    }
  });
}
