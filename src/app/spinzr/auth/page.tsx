"use client";

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useSupabaseSession } from '@/lib/useSupabaseSession';
import Link from 'next/link';

export default function AuthPage() {
  const { session } = useSupabaseSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (session) {
    return (
      <div className="max-w-sm mx-auto p-6 border rounded">
        <h2 className="text-lg font-semibold mb-2">You are signed in</h2>
        <p className="text-sm mb-4">Continue to create or manage your listings.</p>
        <div className="flex gap-2">
          <Link href="/spinzr" className="px-3 py-2 rounded bg-olive text-white">Home</Link>
          <Link href="/spinzr/create" className="px-3 py-2 rounded border border-chocolate text-chocolate">Create listing</Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) setError(err.message);
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto p-6 border rounded">
      <h1 className="text-xl font-semibold mb-4">{mode === 'signin' ? 'Sign in' : 'Create account'}</h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <div>
          <label className="block text-sm mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full px-3 py-2 rounded bg-olive text-white disabled:opacity-60"
          disabled={loading}
        >
          {loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
        </button>
        <div className="text-sm text-center">
          {mode === 'signin' ? (
            <button type="button" className="underline" onClick={() => setMode('signup')}>Create an account</button>
          ) : (
            <button type="button" className="underline" onClick={() => setMode('signin')}>Have an account? Sign in</button>
          )}
        </div>
      </form>
    </div>
  );
}