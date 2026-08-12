'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { getBrowserClient } from '@/lib/supabase/client';

type EventRow = {
  name: string;
  status: string;
  photo_count: number;
  collage_url: string | null;
};

export default function AdminPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [closing, setClosing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const supabase = getBrowserClient();

  async function loadEvent() {
    const { data } = await supabase
      .from('events')
      .select('name, status, photo_count, collage_url')
      .eq('slug', slug)
      .single();
    setEvent(data);
  }

  useEffect(() => {
    async function init() {
      await loadEvent();
    }
    void init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!qrCanvasRef.current || !event || event.collage_url) return;
    const uploadUrl = `${window.location.origin}/upload/${slug}`;
    void QRCode.toCanvas(qrCanvasRef.current, uploadUrl, { width: 200 });
  }, [slug, event]);

  async function handleClose() {
    setClosing(true);
    setErrorMessage('');
    const res = await fetch(`/api/events/${slug}/close`, { method: 'POST' });
    if (!res.ok) {
      const body = await res.json();
      setErrorMessage(body.error ?? 'Failed to close event');
      setClosing(false);
      return;
    }
    await loadEvent();
    setClosing(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (!event) {
    return (
      <main className="admin-page">
        <p>Loading…</p>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <button type="button" onClick={handleSignOut}>
        Sign out
      </button>
      <h1>{event.name}</h1>
      <p>Status: {event.status}</p>
      <p>Photos uploaded: {event.photo_count}</p>
      {errorMessage && <p className="error">{errorMessage}</p>}
      {event.collage_url ? (
        <>
          <img
            src={event.collage_url}
            alt="Event collage"
            style={{ maxWidth: 400 }}
          />
          <a href={event.collage_url} download>
            Download collage
          </a>
        </>
      ) : (
        <>
          <canvas ref={qrCanvasRef} />
          <p>Guests scan this to upload photos.</p>
          <button onClick={handleClose} disabled={closing}>
            {closing ? 'Closing event…' : 'Close event & generate collage'}
          </button>
        </>
      )}
    </main>
  );
}
