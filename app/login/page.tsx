'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const redirectTo = useSearchParams().get('redirectTo') ?? '/dashboard';
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [signedUpMessage, setSignedUpMessage] = useState('');
  const supabase = getBrowserClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSignedUpMessage('');

    if (mode === 'sign-up') {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setErrorMessage(error.message);
        setSubmitting(false);
        return;
      }
      setSignedUpMessage(
        'Account created. Check your email to confirm, then sign in.',
      );
      setMode('sign-in');
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setErrorMessage(error.message);
      setSubmitting(false);
      return;
    }
    router.push(redirectTo);
    router.refresh();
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
        style={{ width: 'min(360px, 100%)', padding: '2rem 1.75rem' }}
      >
        <h1
          style={{
            fontSize: '1.75rem',
            color: 'var(--ink-on-paper)',
            marginBottom: '0.35rem',
          }}
        >
          {mode === 'sign-in' ? 'Sign in' : 'Create an account'}
        </h1>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--ink-on-paper-muted)',
            marginBottom: '1.5rem',
          }}
        >
          {mode === 'sign-in'
            ? 'Manage your events and download collages.'
            : 'Takes a second — no invite needed.'}
        </p>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
        >
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            required
            style={{
              background: 'var(--paper-dim)',
              color: 'var(--ink-on-paper)',
            }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            required
            minLength={6}
            style={{
              background: 'var(--paper-dim)',
              color: 'var(--ink-on-paper)',
            }}
          />
          <button type="submit" className="flash" disabled={submitting}>
            <span className="flash-dot" />
            {submitting
              ? 'Please wait…'
              : mode === 'sign-in'
                ? 'Sign in'
                : 'Sign up'}
          </button>
        </form>

        {errorMessage && (
          <p className="error" style={{ marginTop: '0.75rem' }}>
            {errorMessage}
          </p>
        )}
        {signedUpMessage && (
          <p
            style={{
              marginTop: '0.75rem',
              fontSize: '0.85rem',
              color: 'var(--ink-on-paper-muted)',
            }}
          >
            {signedUpMessage}
          </p>
        )}

        <button
          type="button"
          onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
          style={{
            marginTop: '1.25rem',
            width: '100%',
            background: 'transparent',
            color: 'var(--ink-on-paper-muted)',
            border: 'none',
            padding: 0,
            fontFamily: 'var(--font-body)',
            fontWeight: 400,
            textTransform: 'none',
            fontSize: '0.85rem',
            textAlign: 'center',
            cursor: 'pointer',
          }}
        >
          {mode === 'sign-in'
            ? 'Need an account? Sign up'
            : 'Have an account? Sign in'}
        </button>
      </div>
    </main>
  );
}
