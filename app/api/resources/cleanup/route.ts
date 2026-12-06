import { adminClient } from '@/lib/supabase/admin';
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) return new Response(null, {
    status: 401
  });
  const db = adminClient(),
    cutoff = new Date(Date.now() - 86400000).toISOString();
  const {
    data,
    error
  } = await db.from('upload_sessions').select('id,object_path,status').or('status.eq.deleting,and(status.eq.pending,created_at.lt.' + cutoff + ')').limit(100);
  if (error) return new Response('Cleanup unavailable', {
    status: 503
  });
  let removed = 0;
  for (const entry of data) {
    const {
      data: claim,
      error: lock
    } = await db.from('upload_sessions').update({
      status: 'deleting'
    }).eq('id', entry.id).eq('status', entry.status).select('id');
    if (lock || !claim?.length) continue;
    const {
      error: storage
    } = await db.storage.from('campus-resources').remove([entry.object_path]);
    if (storage) continue;
    const {
      error: end
    } = await db.from('upload_sessions').delete().eq('id', entry.id).eq('status', 'deleting');
    if (!end) removed++;
  }
  return Response.json({
    removed
  });
}
