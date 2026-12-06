import {sameOrigin} from '@/lib/http/write';
import { remove } from '@/lib/resources/http';
async function handleDELETE(_: Request, ctx: {
  params: Promise<{
    id: string;
  }>;
}) {
  return remove('papers', (await ctx.params).id);
}

export const DELETE=sameOrigin(handleDELETE);
