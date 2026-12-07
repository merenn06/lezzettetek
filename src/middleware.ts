import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { evaluateAdminAccess } from '@/lib/auth/admin-access';
import {
  createSupabaseMiddlewareClient,
  getPublicOrigin,
} from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  if (!pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createSupabaseMiddlewareClient(request, response);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const origin = getPublicOrigin(request);
  const loginUrl = new URL('/admin/login', origin);
  loginUrl.searchParams.set('redirect', pathname);

  if (!user) {
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (!evaluateAdminAccess(profile?.role)) {
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};