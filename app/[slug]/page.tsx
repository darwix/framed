'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

type Photo = { id: string; storage_path: string };

export default function DisplayPage() {
  const { slug } = useParams<{ slug: string }>();
  const [eventName, setEventName] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [collageUrl, setCollageUrl] = useState<string | null>(null);
  const supabase = getBrowserClient();

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function init() {
      const { data: event } = await supabase
        .from('events')
        .select('id, name, collage_url')
        .eq('slug', slug)
        .single();
      if (!event) return;
      setEventName(event.name);
      setCollageUrl(event.collage_url);

      const { data: existingPhotos } = await supabase
        .from('photos')
        .select('id, storage_path')
        .eq('event_id', event.id)
        .order('uploaded_at', { ascending: false });
      setPhotos(existingPhotos ?? []);

      channel = supabase
        .channel(`photos-${event.id}-${Math.random().toString(36).slice(2)}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'photos',
            filter: `event_id=eq.${event.id}`,
          },
          (payload) => {
            setPhotos((prev) => [payload.new as Photo, ...prev]);
          },
        )
        .subscribe();
    }

    init();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [slug]);

  const bucketUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/photos/';

  if (collageUrl) {
    return (
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3rem 1.5rem',
          gap: '2rem',
        }}
      >
        <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)' }}>{eventName}</h1>
        <img
          src={collageUrl}
          alt="Event collage"
          style={{
            maxWidth: 'min(720px, 100%)',
            width: '100%',
            borderRadius: '3px',
          }}
        />
      </main>
    );
  }

  return (
    <main style={{ padding: '2rem' }}>
      <h1
        style={{
          fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
          marginBottom: '1.5rem',
        }}
      >
        {eventName}
      </h1>
      <div className="photo-grid">
        {photos.map((photo) => (
          <img key={photo.id} src={bucketUrl + photo.storage_path} alt="" />
        ))}
      </div>
    </main>
  );
}
