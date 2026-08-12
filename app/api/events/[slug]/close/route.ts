import { NextRequest, NextResponse } from 'next/server';
import { getServerClient } from '@/lib/supabase/server';
import { generateCollage } from '@/lib/collage';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const token = req.nextUrl.searchParams.get('token');
  const supabase = getServerClient();

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, admin_token, collage_url')
    .eq('slug', slug)
    .single();

  if (eventError || !event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
  if (token !== event.admin_token) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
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

  const imageBuffers = await Promise.all(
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

  const collageBuffer = await generateCollage(imageBuffers);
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
