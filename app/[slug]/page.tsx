'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

type Photo = { id: string; storage_path: string };

function hashRotation(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return ((hash % 900) / 100) * (hash % 2 === 0 ? 1 : -1);
}

export default function DisplayPage() {
  const { slug } = useParams<{ slug: string }>();
  const [eventName, setEventName] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [collageUrl, setCollageUrl] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const hasLoadedInitial = useRef(false);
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
      hasLoadedInitial.current = true;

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
            setFlash(true);
            setTimeout(() => setFlash(false), 220);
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
    <main style={{ padding: '2rem', position: 'relative' }}>
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          background: '#fff',
          pointerEvents: 'none',
          opacity: flash ? 0.85 : 0,
          transition: flash
            ? 'opacity 0.05s ease-out'
            : 'opacity 0.35s ease-in',
          zIndex: 50,
        }}
      />
      <h1
        style={{
          fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
          marginBottom: '2rem',
        }}
      >
        {eventName}
      </h1>
      <div className="wall">
        {photos.map((photo) => {
          const style = {
            '--rot': `${hashRotation(photo.id)}deg`,
          } as React.CSSProperties;
          return (
            <div key={photo.id} className="wall-photo" style={style}>
              <img src={bucketUrl + photo.storage_path} alt="" />
            </div>
          );
        })}
      </div>
    </main>
  );
}
