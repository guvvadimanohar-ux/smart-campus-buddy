import { z } from 'zod';
import { viewer } from '@/lib/db/session';
import { createClient } from '@/lib/supabase/server';
export async function GET(req: Request) {
  if (!(await viewer())) return Response.json({
    error: 'Sign in required'
  }, {
    status: 401
  });
  const db = await createClient(),
    {
      data: role
    } = await db.rpc('campus_role');
  if (!['admin', 'grievance_staff'].includes(role)) return Response.json({
    error: 'Staff access required'
  }, {
    status: 403
  });
  const f = z.object({
    q: z.string().max(100).optional(),
    status: z.enum(['Pending', 'Under Review', 'Resolved']).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1)
  }).safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!f.success) return Response.json({
    error: 'Invalid filters'
  }, {
    status: 400
  });
  const {
    page,
    status,
    q
  } = f.data;
  let query = db.from('complaints').select('id,ticket,title,description,category,urgent,status,updated_at').order('urgent', {
    ascending: false
  }).order('created_at', {
    ascending: false
  }).range((page - 1) * 20, page * 20 - 1);
  if (status) query = query.eq('status', status);
  if (q) query = query.ilike('title', '%' + q + '%');
  const {
    data,
    error
  } = await query;
  return error ? Response.json({
    error: 'Queue unavailable'
  }, {
    status: 503
  }) : Response.json(data);
}
