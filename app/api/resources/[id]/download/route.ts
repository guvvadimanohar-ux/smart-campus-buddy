import { download } from '@/lib/resources/http';
export async function GET(_: Request, ctx: {
  params: Promise<{
    id: string;
  }>;
}) {
  return download((await ctx.params).id);
}
