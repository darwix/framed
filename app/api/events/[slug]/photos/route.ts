import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getServerClient } from '@/lib/supabase/server';

const PHOTO_CAP = Number(process.env.PHOTO_CAP ?? 100);
const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const supabase = getServerClient();

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, status, photo_count')
    .eq('slug', slug)
    .single();

  if (eventError || !event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
  if (event.status === 'closed') {
    return NextResponse.json({ error: 'Event has ended' }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 });
  }

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: 'Only JPEG and PNG photos are allowed' },
      { status: 400 },
    );
  }
  const storagePath = `${event.id}/${randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(storagePath, file, { contentType: file.type });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { error: insertError } = await supabase
    .from('photos')
    .insert({ event_id: event.id, storage_path: storagePath });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  const newCount = event.photo_count + 1;
  const updates: Record<string, unknown> = { photo_count: newCount };
  if (newCount >= PHOTO_CAP) {
    updates.status = 'closed';
  }
  await supabase.from('events').update(updates).eq('id', event.id);

  return NextResponse.json({ path: storagePath }, { status: 201 });
}
