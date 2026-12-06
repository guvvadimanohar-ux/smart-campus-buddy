import {sameOrigin} from '@/lib/http/write';
import { update } from '@/lib/grievances/desk';
async function handlePATCH(req: Request, ctx: {
  params: Promise<{
    id: string;
  }>;
}) {
  return update(req, (await ctx.params).id);
}

export const PATCH=sameOrigin(handlePATCH);
