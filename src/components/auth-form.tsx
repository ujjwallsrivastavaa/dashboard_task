'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface AuthFormProps {
  mode: 'login' | 'signup';
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSignup = mode === 'signup';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    const response = await fetch(isSignup ? '/api/auth/signup' : '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Something went wrong');
      setLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <main className="auth-wrap">
      <section className="auth-card card">
        <div className="stack" style={{ gap: 10 }}>
          <span className="pill">Team Task Manager</span>
          <h1>{isSignup ? 'Create your workspace' : 'Welcome back'}</h1>
          <p className="muted small">
            {isSignup
              ? 'Set up your account to start collaborating on projects and tasks.'
              : 'Sign in to manage projects, assign work, and track progress.'}
          </p>
        </div>

        <form className="stack" style={{ marginTop: 24 }} onSubmit={handleSubmit}>
          {isSignup ? (
            <label className="stack">
              <span className="label">Name</span>
              <input
                className="input"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Alex Morgan"
                required
              />
            </label>
          ) : null}

          <label className="stack">
            <span className="label">Email</span>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="alex@company.com"
              required
            />
          </label>

          <label className="stack">
            <span className="label">Password</span>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              placeholder="••••••••"
              required
            />
          </label>

          {error ? <div className="toast" style={{ borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fecaca' }}>{error}</div> : null}

          <button className="button" type="submit" disabled={loading}>
            {loading ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <div className="row" style={{ marginTop: 18, justifyContent: 'space-between' }}>
          <p className="muted small" style={{ margin: 0 }}>
            {isSignup ? 'Already have an account?' : 'Need an account?'}
          </p>
          <Link className="button-secondary" href={isSignup ? '/login' : '/signup'}>
            {isSignup ? 'Sign in' : 'Create account'}
          </Link>
        </div>
      </section>
    </main>
  );
}
