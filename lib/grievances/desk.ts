import {rateLimit} from '@/lib/http/rate-limit';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { complaint } from '@/lib/validation/forms';
import { adminClient } from '@/lib/supabase/admin';
import { viewer } from '@/lib/db/session';
import { createClient } from '@/lib/supabase/server';
import { failure } from '@/lib/http/response';
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
export const receipt = (ticket: number) => 'GRV-' + String(ticket).padStart(4, '0');
export async function submit(req: Request) {
  const parsed = complaint.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return failure('Check the title, category and description (10–4000 characters).', 400);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return failure('The grievance desk is currently unavailable.', 503);
  const limited=await rateLimit('desk-submit',20);
  if(limited)return limited;
  const token = randomBytes(32).toString('hex');
  const {
    data,
    error
  } = await adminClient().from('complaints').insert({
    ...parsed.data,
    token_hash: hash(token)
  }).select('ticket').single();
  return error ? failure('Unable to file this report.', 503) : Response.json({
    ticket: receipt(data.ticket),
    token
  }, {
    status: 201,
    headers: {
      'Cache-Control': 'no-store'
    }
  });
}
export async function track(req: Request) {
  const parsed = z.object({
    token: z.string().regex(/^[0-9a-f]{64}$/)
  }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return failure('Enter your full tracking token.', 400);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return failure('Tracking is unavailable.', 503);
  const limited=await rateLimit('desk-track',100);
  if(limited)return limited;
  const {
    data,
    error
  } = await adminClient().from('complaints').select('ticket,status,updated_at,complaint_updates(status,public_message,created_at)').eq('token_hash', hash(parsed.data.token)).maybeSingle();
  if (error) return failure('Status unavailable.', 503);
  return data ? Response.json({
    ticket: receipt(data.ticket),
    status: data.status,
    updates: data.complaint_updates
  }, {
    headers: {
      'Cache-Control': 'no-store'
    }
  }) : failure('No matching receipt.', 404);
}
export async function update(req: Request, id: string) {
  if (!(await viewer())) return failure('Sign in required.', 401);
  const db = await createClient();
  const {
    data: role
  } = await db.rpc('campus_role');
  if (!['admin', 'grievance_staff'].includes(role)) return failure('Staff access required.', 403);
  const parsed = z.object({
    status: z.enum(['Under Review', 'Resolved']),
    message: z.string().max(1000),
    note: z.string().max(2000)
  }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return failure('Check the update fields.', 400);
  const {
    error
  } = await db.rpc('update_grievance', {
    report_id: id,
    new_status: parsed.data.status,
    message: parsed.data.message,
    note: parsed.data.note
  });
  return error ? failure('The assignment or status changed. Refresh the queue.', 409) : Response.json({
    saved: true
  });
}
