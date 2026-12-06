import { z } from 'zod';
import { viewer } from '@/lib/db/session';
import { events, categories } from '@/lib/campus/queries';
export async function GET(req: Request) {
  if (!(await viewer())) return Response.json({
    error: 'Sign in required'
  }, {
    status: 401
  });
  const f = z.object({
    category: z.enum(categories).optional(),
    from: z.iso.datetime({
      offset: true
    }).optional(),
    to: z.iso.datetime({
      offset: true
    }).optional(),
    page: z.coerce.number().int().min(1).default(1)
  }).safeParse(Object.fromEntries(new URL(req.url).searchParams));
  return f.success ? Response.json(await events(f.data.category, f.data.from, f.data.to, f.data.page)) : Response.json({
    error: 'Invalid event filters'
  }, {
    status: 400
  });
}
