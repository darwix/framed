'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

type EventRow = {
  slug: string;
  name: string;
  status: string;
  photo_count: number;
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const supabase = getBrowserClient();
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function loadEvents() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('events')
      .select('slug, name, status, photo_count, created_at')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false });
    setEvents(data ?? []);
  }

  useEffect(() => {
    async function init() {
      await loadEvents();
    }
    void init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

    if (!res.ok) {
      const body = await res.json();
      setErrorMessage(body.error ?? 'Failed to create event');
      setCreating(false);
      return;
    }

    setName('');
    setShowForm(false);
    setCreating(false);
    await loadEvents();
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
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
        <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)' }}>Your events</h1>
        <button
          type="button"
          onClick={handleSignOut}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            fontFamily: 'var(--font-body)',
            fontWeight: 400,
            textTransform: 'none',
            fontSize: '0.85rem',
            color: 'var(--ink-muted)',
            cursor: 'pointer',
          }}
        >
          Sign out
        </button>
      </div>

      {!showForm && (
        <button
          type="button"
          className="flash"
          onClick={() => setShowForm(true)}
        >
          <span className="flash-dot" />
          Start an event
        </button>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="strip"
          style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
            alignItems: 'center',
            padding: '1.25rem',
          }}
        >
          <input
            type="text"
            placeholder="Event name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={creating}
            autoFocus
            style={{ flex: '1 1 200px' }}
          />
          <button
            type="submit"
            className="flash"
            disabled={creating || !name.trim()}
          >
            <span className="flash-dot" />
            {creating ? 'Creating…' : 'Create'}
          </button>
          <button
            type="button"
            className="ghost"
            onClick={() => setShowForm(false)}
            disabled={creating}
          >
            Cancel
          </button>
        </form>
      )}
      {errorMessage && <p className="error">{errorMessage}</p>}

      <div style={{ marginTop: '3rem' }}>
        {events === null && (
          <p style={{ color: 'var(--ink-muted)' }}>Loading…</p>
        )}
        {events !== null && events.length === 0 && (
          <p style={{ color: 'var(--ink-muted)' }}>
            No events yet. Start one above.
          </p>
        )}
        {events !== null && events.length > 0 && (
          <ul
            style={{
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            {events.map((event) => (
              <li key={event.slug}>
                <Link
                  href={`/admin/${event.slug}`}
                  className="strip"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1.1rem 1.4rem',
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.05rem',
                        textTransform: 'uppercase',
                        letterSpacing: '-0.005em',
                        color: 'var(--ink-on-paper)',
                      }}
                    >
                      {event.name}
                    </p>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--ink-on-paper-muted)',
                        marginTop: '0.3rem',
                      }}
                    >
                      {event.photo_count} photos
                    </p>
                  </div>
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      padding: '0.3rem 0.7rem',
                      borderRadius: '999px',
                      background:
                        event.status === 'open'
                          ? 'var(--flash-ring)'
                          : 'transparent',
                      border:
                        event.status === 'open'
                          ? 'none'
                          : '1px solid var(--ink-on-paper-muted)',
                      color:
                        event.status === 'open'
                          ? 'var(--flash)'
                          : 'var(--ink-on-paper-muted)',
                    }}
                  >
                    {event.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
