'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

export default function UploadPage() {
  const { slug } = useParams<{ slug: string }>();
  const [status, setStatus] = useState<
    | 'checking'
    | 'idle'
    | 'uploading'
    | 'done'
    | 'closed'
    | 'error'
    | 'not-found'
  >('checking');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    async function checkEvent() {
      const supabase = getBrowserClient();
      const { data } = await supabase.rpc('get_event_public', {
        p_slug: slug,
      });
      const event = data?.[0];
      if (!event) {
        setStatus('not-found');
      } else if (event.status === 'closed') {
        setStatus('closed');
      } else {
        setStatus('idle');
      }
    }
    void checkEvent();
  }, [slug]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus('uploading');
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`/api/events/${slug}/photos`, {
      method: 'POST',
      body: formData,
    });

    if (res.status === 403) {
      setStatus('closed');
      return;
    }
    if (!res.ok) {
      const body = await res.json();
      setErrorMessage(body.error ?? 'Upload failed');
      setStatus('error');
      return;
    }
    setStatus('done');
    e.target.value = '';
  }

  if (status === 'not-found') {
    notFound();
  }

  if (status === 'checking') {
    return null;
  }

  if (status === 'closed') {
    return (
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3rem 1.5rem',
        }}
      >
        <div
          className="strip"
          style={{
            width: 'min(320px, 100%)',
            padding: '2rem 1.5rem',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '1.5rem', color: 'var(--ink-on-paper)' }}>
            This event has ended
          </h1>
          <p
            style={{
              fontSize: '0.85rem',
              color: 'var(--ink-on-paper-muted)',
              marginTop: '0.4rem',
              marginBottom: '1.75rem',
            }}
          >
            Uploads are closed, but the wall is still up.
          </p>
          <Link
            href={`/${slug}`}
            className="flash"
            target="_blank"
            style={{
              display: 'inline-flex',
              width: '100%',
              justifyContent: 'center',
            }}
          >
            <span className="flash-dot" />
            Open the wall
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem 1.5rem',
      }}
    >
      <div
        className="strip"
        style={{
          width: 'min(320px, 100%)',
          padding: '2rem 1.5rem',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', color: 'var(--ink-on-paper)' }}>
          Share a photo
        </h1>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--ink-on-paper-muted)',
            marginTop: '0.4rem',
            marginBottom: '1.75rem',
          }}
        >
          It&rsquo;ll be on the wall in seconds.
        </p>

        <label
          className="flash"
          style={{
            display: 'inline-flex',
            width: '100%',
            justifyContent: 'center',
            cursor: status === 'uploading' ? 'not-allowed' : 'pointer',
            opacity: status === 'uploading' ? 0.6 : 1,
          }}
        >
          <span className="flash-dot" />
          {status === 'uploading' ? 'Uploading…' : 'Take or choose a photo'}
          <input
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            onChange={handleFileChange}
            disabled={status === 'uploading'}
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              opacity: 0,
              overflow: 'hidden',
            }}
          />
        </label>

        {status === 'done' && (
          <p
            style={{
              marginTop: '1.25rem',
              fontSize: '0.85rem',
              color: 'var(--ink-on-paper-muted)',
            }}
          >
            Photo added! Take another whenever you like.
          </p>
        )}
        {status === 'error' && (
          <p className="error" style={{ marginTop: '1.25rem' }}>
            {errorMessage}
          </p>
        )}

        <Link
          href={`/${slug}`}
          className="ghost"
          target="_blank"
          style={{
            display: 'inline-flex',
            width: '100%',
            justifyContent: 'center',
            marginTop: '1.25rem',
            color: 'var(--ink-on-paper-muted)',
            borderColor: 'var(--ink-on-paper-muted)',
          }}
        >
          Open the wall
        </Link>
      </div>
    </main>
  );
}
