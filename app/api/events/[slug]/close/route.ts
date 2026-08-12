import { NextRequest, NextResponse } from 'next/server';
import { getServerClient } from '@/lib/supabase/server';
import { getRouteClient } from '@/lib/supabase/route-client';
import { generateCollage } from '@/lib/collage';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const authRes = NextResponse.next();
  const authClient = getRouteClient(req, authRes);
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  const supabase = getServerClient();

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, owner_id, collage_url')
    .eq('slug', slug)
    .single();

  if (eventError || !event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
  if (event.owner_id && event.owner_id !== user.id) {
    return NextResponse.json({ error: 'Not your event' }, { status: 403 });
  }
  if (event.collage_url) {
    return NextResponse.json(
      { error: 'Collage already generated' },
      { status: 409 },
    );
  }

  const { data: photos, error: photosError } = await supabase
    .from('photos')
    .select('id, storage_path')
    .eq('event_id', event.id);

  if (photosError) {
    return NextResponse.json({ error: photosError.message }, { status: 500 });
  }
  if (!photos || photos.length === 0) {
    return NextResponse.json(
      { error: 'Add at least one photo before closing the event' },
      { status: 400 },
    );
  }

  let imageBuffers: Buffer[];
  try {
    imageBuffers = await Promise.all(
      (photos ?? []).map(async (photo) => {
        const { data, error } = await supabase.storage
          .from('photos')
          .download(photo.storage_path);
        if (error || !data) {
          throw new Error(`Failed to download ${photo.storage_path}`);
        }
        return Buffer.from(await data.arrayBuffer());
      }),
    );
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }

  let collageBuffer: Buffer;
  try {
    collageBuffer = await generateCollage(imageBuffers);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
  const collagePath = `collages/${event.id}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(collagePath, collageBuffer, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: publicUrlData } = supabase.storage
    .from('photos')
    .getPublicUrl(collagePath);

  if (photos && photos.length > 0) {
    await supabase.storage
      .from('photos')
      .remove(photos.map((p) => p.storage_path));
    await supabase.from('photos').delete().eq('event_id', event.id);
  }

  await supabase
    .from('events')
    .update({
      status: 'closed',
      collage_url: publicUrlData.publicUrl,
      collage_generated_at: new Date().toISOString(),
    })
    .eq('id', event.id);

  return NextResponse.json({ collageUrl: publicUrlData.publicUrl });
}
