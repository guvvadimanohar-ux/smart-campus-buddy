import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  if (!params.has('error') && !params.has('error_code')) {
    if (code) {
      const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(params.get('flow') === 'recovery' ? '/reset' : '/home', req.url));
      }
    } else if (tokenHash && (type === 'recovery' || type === 'signup' || type === 'email')) {
      const { error } = await (await createClient()).auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) {
        return NextResponse.redirect(new URL(type === 'recovery' ? '/reset' : '/home', req.url));
      }
    }
  }
  return new Response('This email link is invalid or expired. For password recovery, request a fresh link from /forgot and open it in the browser where you requested it.', {
    status: 400,
    headers: { 'Cache-Control': 'no-store' },
  });
}
