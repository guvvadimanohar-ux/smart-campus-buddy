import { viewer } from '@/lib/db/session';
import { createClient } from '@/lib/supabase/server';
import { calendar } from '@/lib/campus/time';
export async function GET(_: Request, ctx: {
  params: Promise<{
    id: string;
  }>;
}) {
  if (!(await viewer())) return new Response('Sign in required', {
    status: 401
  });
  const {
    data
  } = await (await createClient()).from('events').select('*').eq('id', (await ctx.params).id).eq('published', true).maybeSingle();
  return data ? new Response(calendar(data), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="campus-event.ics"'
    }
  }) : new Response('Event unavailable', {
    status: 404
  });
}
