'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setToken } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const r = await api('/auth/login', { method: 'POST', body: f });
      setToken(r.token);
      router.push('/portal');
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-neutral-950">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">Students, faculty and staff use the same login.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block"><span className="label">Email</span>
          <input className="input" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </label>
        <label className="block"><span className="label">Password</span>
          <input className="input" type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </label>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy} data-loading={busy || undefined}>{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">New here? <Link href="/signup" className="font-semibold text-brand-700">Create an account</Link></p>
    </>
  );
}
