import {sameOrigin} from '@/lib/http/write';
import { complete } from '@/lib/resources/http';
async function handlePOST(_: Request, ctx: {
  params: Promise<{
    id: string;
  }>;
}) {
  return complete((await ctx.params).id);
}

export const POST=sameOrigin(handlePOST);
