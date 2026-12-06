import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { configured, credentials } from './lib/supabase/config';
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request
  });
  let confirmed = false;
  if (configured()) {
    const {
      url,
      key
    } = credentials();
    const db = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          for (const {
            name,
            value
          } of values) request.cookies.set(name, value);
          response = NextResponse.next({
            request
          });
          for (const {
            name,
            value,
            options
          } of values) response.cookies.set(name, value, options);
        }
      }
    });
    const {
      data
    } = await db.auth.getUser();
    confirmed = Boolean(data.user?.email_confirmed_at);
  }
  if (!confirmed) {
    const redirect = NextResponse.redirect(new URL('/login', request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}
export const config = {
  matcher: ['/manage/:path*', '/home/:path*', '/dashboard/:path*', '/profile/:path*', '/notes/:path*', '/papers/:path*', '/events/:path*', '/timetable/:path*', '/ai-buddy/:path*', '/complaints/admin/:path*', '/reset/:path*']
};
