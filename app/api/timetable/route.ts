import { z } from 'zod';
import { viewer } from '@/lib/db/session';
import { classes } from '@/lib/campus/queries';
import { campusDate } from '@/lib/campus/time';
export async function GET(req: Request) {
  if (!(await viewer())) return Response.json({
    error: 'Sign in required'
  }, {
    status: 401
  });
  const date = new URL(req.url).searchParams.get('date') ?? campusDate();
  return z.iso.date().safeParse(date).success ? Response.json(await classes(date)) : Response.json({
    error: 'Invalid date'
  }, {
    status: 400
  });
}
