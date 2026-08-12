'use client';

import { useRouter } from 'next/navigation';

const frames = [
  {
    bg: 'radial-gradient(circle at 35% 30%, #fff3d6, #d68a3f 55%, #241108 100%)',
  },
  {
    bg: 'radial-gradient(circle at 60% 40%, #ffe9e0, #c9553f 55%, #1a0d08 100%)',
  },
  {
    bg: 'radial-gradient(circle at 45% 55%, #e3f0ff, #4a7bb0 55%, #0a1420 100%)',
  },
];

const steps = [
  { name: 'Scan', detail: 'Point a phone camera at the code on the table.' },
  { name: 'Snap', detail: 'Take or pick a photo. No account, no app.' },
  {
    name: 'Shared',
    detail: "It's on the big screen before you sit back down.",
  },
];

export default function Home() {
  const router = useRouter();

  function handleStart() {
    router.push(`/login?redirectTo=${encodeURIComponent('/dashboard')}`);
  }

  return (
    <>
      <section
        style={{
          padding: '5rem 1.5rem 4rem',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) auto',
          gap: '3rem',
          alignItems: 'center',
          maxWidth: '1080px',
          margin: '0 auto',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(2.75rem, 7vw, 5rem)',
              lineHeight: 0.95,
            }}
          >
            Framed
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 500,
              fontSize: '1.1rem',
              color: 'var(--ink-muted)',
              marginTop: '1rem',
              maxWidth: '30ch',
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
            }}
          >
            Scan. Snap. It&rsquo;s on the wall.
          </p>
          <p
            style={{
              marginTop: '1rem',
              maxWidth: '38ch',
              color: 'var(--ink-muted)',
              lineHeight: 1.6,
            }}
          >
            Guests upload straight from their phone, no account. Photos hit your
            live display instantly. When the night&rsquo;s over, download one
            collage of everything the room shared.
          </p>

          <button
            type="button"
            className="flash"
            onClick={handleStart}
            style={{ marginTop: '2.5rem' }}
          >
            <span className="flash-dot" />
            Start an event
          </button>
        </div>

        <div
          className="strip"
          style={{ transform: 'rotate(-2deg)', width: 'min(220px, 60vw)' }}
        >
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
          >
            {frames.map((frame, i) => (
              <div
                key={i}
                style={{
                  aspectRatio: '4 / 3',
                  borderRadius: '1px',
                  background: frame.bg,
                  filter: 'contrast(1.15) saturate(1.1)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, transparent 30%)',
                  }}
                />
              </div>
            ))}
          </div>
          <p className="strip-caption">booth 01 · tonight</p>
        </div>
      </section>

      <section
        style={{
          background: 'var(--stage-alt)',
          padding: '4rem 1.5rem 5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 'clamp(1.5rem, 5vw, 4rem)',
            maxWidth: '900px',
            margin: '0 auto',
            flexWrap: 'wrap',
            textAlign: 'center',
          }}
        >
          {steps.map((step) => (
            <div key={step.name} style={{ maxWidth: '220px' }}>
              <h3
                style={{
                  fontSize: '1.4rem',
                  color: 'var(--flash)',
                  marginBottom: '0.5rem',
                }}
              >
                {step.name}
              </h3>
              <p style={{ color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                {step.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
