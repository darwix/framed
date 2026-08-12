import { NextRequest, NextResponse } from 'next/server';
import { getRouteClient } from '@/lib/supabase/route-client';

const PROTECTED_PATHS = ['/admin', '/dashboard'];
const GUEST_ONLY_PATHS = ['/', '/login'];

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const supabase = getRouteClient(req, res);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const isGuestOnly = GUEST_ONLY_PATHS.includes(pathname);

  if (isProtected && !user) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isGuestOnly && user) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return res;
}

export const config = {
  matcher: ['/', '/login', '/admin/:path*', '/dashboard/:path*'],
};
