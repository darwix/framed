'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, useParams, useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { getBrowserClient } from '@/lib/supabase/client';

type EventRow = {
  name: string;
  status: string;
  photo_count: number;
  collage_url: string | null;
  owner_id: string | null;
};

export default function AdminPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [closing, setClosing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [collageRatio, setCollageRatio] = useState(1);
  const [linkCopied, setLinkCopied] = useState(false);
  const supabase = getBrowserClient();

  async function loadEvent() {
    const { data } = await supabase
      .from('events')
      .select('name, status, photo_count, collage_url, owner_id')
      .eq('slug', slug)
      .single();
    setEvent(data);
  }

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data } = await supabase
        .from('events')
        .select('name, status, photo_count, collage_url, owner_id')
        .eq('slug', slug)
        .single();
      if (!data) {
        setForbidden(true);
        return;
      }
      if (data.owner_id && user && data.owner_id !== user.id) {
        setForbidden(true);
        return;
      }
      setEvent(data);
    }
    void init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!qrCanvasRef.current || !event) return;
    if (event.collage_url || event.status === 'closed') return;
    const uploadUrl = `${window.location.origin}/upload/${slug}`;
    void QRCode.toCanvas(qrCanvasRef.current, uploadUrl, {
      width: 220,
      color: { dark: '#100e12', light: '#00000000' },
    });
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

  async function handleCopyLink() {
    const uploadUrl = `${window.location.origin}/upload/${slug}`;
    await navigator.clipboard.writeText(uploadUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (forbidden) {
    notFound();
  }

  if (!event) {
    return (
      <main
        style={{ maxWidth: '720px', margin: '0 auto', padding: '4rem 1.5rem' }}
      >
        <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>
      </main>
    );
  }

  return (
    <main
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        padding: '4rem 1.5rem 5rem',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          paddingBottom: '1.5rem',
          marginBottom: '2.5rem',
          borderBottom: '1px solid var(--stage-alt)',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)' }}>
            {event.name}
          </h1>
          <p
            style={{
              fontSize: '0.85rem',
              color: 'var(--ink-muted)',
              marginTop: '0.4rem',
            }}
          >
            {event.photo_count} photos ·{' '}
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                fontSize: '0.75rem',
                color:
                  event.status === 'open' ? 'var(--flash)' : 'var(--ink-muted)',
              }}
            >
              {event.status}
            </span>
          </p>
        </div>
        <button type="button" onClick={handleSignOut}>
          Sign out
        </button>
      </div>

      {errorMessage && (
        <p className="error" style={{ marginBottom: '1.5rem' }}>
          {errorMessage}
        </p>
      )}

      {event.collage_url ? (
        <div className="strip" style={{ maxWidth: '420px', padding: '1rem' }}>
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: collageRatio,
            }}
          >
            <Image
              src={event.collage_url}
              alt="Event collage"
              fill
              sizes="(max-width: 420px) 100vw, 420px"
              style={{ objectFit: 'contain', borderRadius: '1px' }}
              onLoad={(e) => {
                const img = e.currentTarget;
                setCollageRatio(img.naturalWidth / img.naturalHeight);
              }}
            />
          </div>
          <p className="strip-caption" style={{ marginBottom: '1rem' }}>
            the room, developed
          </p>
          <a
            href={event.collage_url}
            download
            className="flash"
            style={{
              display: 'inline-flex',
              width: '100%',
              justifyContent: 'center',
            }}
          >
            <span className="flash-dot" />
            Download collage
          </a>
        </div>
      ) : event.status === 'closed' ? (
        <div
          className="strip"
          style={{ maxWidth: '380px', padding: '1.5rem', textAlign: 'center' }}
        >
          <p style={{ color: 'var(--ink-on-paper)', marginBottom: '1.25rem' }}>
            Photo cap reached — uploads are closed. Generate the collage to
            finish up.
          </p>
          <button
            type="button"
            className="flash"
            onClick={handleClose}
            disabled={closing}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <span className="flash-dot" />
            {closing ? 'Generating…' : 'Generate collage'}
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '2rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <div className="strip" style={{ width: 'min(260px, 100%)' }}>
              <canvas
                ref={qrCanvasRef}
                style={{ display: 'block', width: '100%', height: 'auto' }}
              />
              <p className="strip-caption">guests scan to upload</p>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
                width: '260px',
              }}
            >
              <button
                type="button"
                className="ghost"
                onClick={handleCopyLink}
                style={{ width: '100%' }}
              >
                {linkCopied ? 'Copied!' : 'Copy link'}
              </button>
              <Link
                href={`/${slug}`}
                className="ghost"
                target="_blank"
                style={{
                  display: 'inline-flex',
                  width: '100%',
                  justifyContent: 'center',
                }}
              >
                Open the wall
              </Link>
            </div>
          </div>
          <button
            type="button"
            className="flash"
            onClick={handleClose}
            disabled={closing}
            style={{ width: '260px', justifyContent: 'center' }}
          >
            <span className="flash-dot" />
            {closing ? 'Closing…' : 'Close & generate collage'}
          </button>
        </div>
      )}
    </main>
  );
}
