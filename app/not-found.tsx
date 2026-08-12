import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem 1.5rem',
        textAlign: 'center',
      }}
    >
      <div
        className="strip"
        style={{ width: 'min(320px, 100%)', padding: '2rem 1.75rem' }}
      >
        <h1 style={{ fontSize: '1.75rem', color: 'var(--ink-on-paper)' }}>
          Nothing here
        </h1>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--ink-on-paper-muted)',
            marginTop: '0.5rem',
            marginBottom: '1.5rem',
          }}
        >
          That link doesn&rsquo;t point to an event.
        </p>
        <Link
          href="/"
          className="flash"
          style={{
            display: 'inline-flex',
            width: '100%',
            justifyContent: 'center',
          }}
        >
          <span className="flash-dot" />
          Back home
        </Link>
      </div>
    </main>
  );
}
