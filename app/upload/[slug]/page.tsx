'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';

export default function UploadPage() {
  const { slug } = useParams<{ slug: string }>();
  const [status, setStatus] = useState<
    'idle' | 'uploading' | 'done' | 'closed' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = useState('');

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

  if (status === 'closed') {
    return (
      <main className="upload-page">
        <h1>This event has ended</h1>
      </main>
    );
  }

  return (
    <main className="upload-page">
      <h1>Share a photo</h1>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        disabled={status === 'uploading'}
      />
      {status === 'uploading' && <p>Uploading…</p>}
      {status === 'done' && <p>Photo added! Take another whenever you like.</p>}
      {status === 'error' && <p>Error: {errorMessage}</p>}
    </main>
  );
}
