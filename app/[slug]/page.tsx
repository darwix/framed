'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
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
  const [previewPhoto, setPreviewPhoto] = useState<Photo | null>(null);
  const [loading, setLoading] = useState(true);
  const [collageRatio, setCollageRatio] = useState(1);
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
      setLoading(false);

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
            const newPhoto = payload.new as Photo;
            setPhotos((prev) =>
              prev.some((p) => p.id === newPhoto.id)
                ? prev
                : [newPhoto, ...prev],
            );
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

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setPreviewPhoto(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const bucketUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/photos/';

  if (loading) {
    return (
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>
      </main>
    );
  }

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
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '720px',
            aspectRatio: collageRatio,
          }}
        >
          <Image
            src={collageUrl}
            alt="Event collage"
            fill
            sizes="(max-width: 720px) 100vw, 720px"
            style={{ objectFit: 'contain', borderRadius: '3px' }}
            onLoad={(e) => {
              const img = e.currentTarget;
              setCollageRatio(img.naturalWidth / img.naturalHeight);
            }}
          />
        </div>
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
            <button
              key={photo.id}
              type="button"
              className="wall-photo"
              style={style}
              onClick={() => setPreviewPhoto(photo)}
            >
              <div className="wall-photo-frame">
                <Image
                  src={bucketUrl + photo.storage_path}
                  alt=""
                  fill
                  sizes="200px"
                  className="wall-photo-img"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {previewPhoto && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Close preview"
          onClick={() => setPreviewPhoto(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setPreviewPhoto(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(16, 14, 18, 0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            zIndex: 60,
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 'min(90vw, 800px)',
              height: '85vh',
              borderRadius: '3px',
              boxShadow: '0 30px 80px -10px rgba(0, 0, 0, 0.8)',
            }}
          >
            <Image
              src={bucketUrl + previewPhoto.storage_path}
              alt=""
              fill
              sizes="800px"
              style={{ objectFit: 'contain', borderRadius: '3px' }}
            />
          </div>
        </div>
      )}
    </main>
  );
}
