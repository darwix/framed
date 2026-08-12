import { NextRequest, NextResponse } from 'next/server';
import { createEvent } from '@/lib/events';
import { getRouteClient } from '@/lib/supabase/route-client';

export async function POST(req: NextRequest) {
  const authRes = NextResponse.next();
  const authClient = getRouteClient(req, authRes);
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  const body = await req.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }
  const closesInHours =
    typeof body.closesInHours === 'number' ? body.closesInHours : undefined;

  try {
    const { slug, adminToken } = await createEvent(
      name,
      user.id,
      closesInHours,
    );
    return NextResponse.json({ slug, adminToken }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
