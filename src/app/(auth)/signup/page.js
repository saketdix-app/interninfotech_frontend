'use client';
import PhoneInput from '@/components/PhoneInput';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setToken } from '@/lib/api';

const ROLES = [
  ['STUDENT', 'Student'], ['FACULTY', 'Faculty'], ['COUNSELLOR', 'Counsellor'], ['TELECALLER', 'Tele Caller'],
  ['SALES', 'Sales'], ['MARKETING', 'Marketing'], ['ACCOUNTS', 'Accounts'], ['TPO', 'Training & Placement Officer'],
];

export default function SignupPage() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: 'STUDENT', whatsappOptIn: true });
  const [err, setErr] = useState('');
  const [pending, setPending] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const r = await api('/auth/signup', { method: 'POST', body: f });
      if (r.pending) { setPending(r.message); setBusy(false); return; }
      setToken(r.token);
      router.push('/portal');
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl">⏳</div>
        <h1 className="mt-4 text-2xl font-bold text-neutral-950">Waiting for approval</h1>
        <p className="mt-2 text-slate-600">{pending}</p>
        <Link href="/login" className="btn-primary mt-6">Go to sign in</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-neutral-950">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">Staff accounts are activated after admin approval.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block"><span className="label">I am a</span>
          <select className="input" value={f.role} onChange={set('role')}>
            {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block"><span className="label">Full name</span>
          <input className="input" required value={f.name} onChange={set('name')} autoComplete="name" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Email</span>
            <input className="input" type="email" required value={f.email} onChange={set('email')} autoComplete="email" />
          </label>
          <label className="block"><span className="label">Mobile (WhatsApp)</span>
            <PhoneInput required value={f.phone} onChange={set('phone')} />
          </label>
        </div>
        <label className="block"><span className="label">Password</span>
          <input className="input" type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" />
          <span className="mt-1 block text-xs text-slate-400">At least 8 characters</span>
        </label>
        {f.role === 'STUDENT' && (
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" className="mt-0.5" checked={f.whatsappOptIn} onChange={set('whatsappOptIn')} />
            Send my fee receipts and updates on WhatsApp
          </label>
        )}
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy} data-loading={busy || undefined}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">Already have an account? <Link href="/login" className="font-semibold text-brand-700">Sign in</Link></p>
    </>
  );
}
