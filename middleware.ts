import { NextRequest, NextResponse } from 'next/server';
import { getRouteClient } from '@/lib/supabase/route-client';

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const supabase = getRouteClient(req, res);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirectTo', req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return res;
}

export const config = {
  matcher: ['/admin/:path*', '/dashboard/:path*'],
};
