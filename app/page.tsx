'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setCreating(true);
    setErrorMessage('');
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });

    if (res.status === 401) {
      router.push(`/login?redirectTo=${encodeURIComponent('/')}`);
      return;
    }
    if (!res.ok) {
      const body = await res.json();
      setErrorMessage(body.error ?? 'Failed to create event');
      setCreating(false);
      return;
    }

    const { slug } = await res.json();
    router.push(`/admin/${slug}`);
  }

  return (
    <main>
      <h1>Framed</h1>
      <p>
        Guests scan a QR code to drop photos onto a live screen at your event.
        When it&apos;s over, download one collage of everything.
      </p>
      <form onSubmit={handleCreate}>
        <input
          type="text"
          placeholder="Event name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={creating}
        />
        <button type="submit" disabled={creating || !name.trim()}>
          {creating ? 'Creating…' : 'Create event'}
        </button>
      </form>
      {errorMessage && <p className="error">{errorMessage}</p>}
    </main>
  );
}
