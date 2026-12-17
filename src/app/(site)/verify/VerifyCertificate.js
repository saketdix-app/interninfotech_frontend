'use client';
// Public certificate check: anyone can confirm a certificate is real by its verification code.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_URL } from '@/lib/api';

export default function VerifyCertificate({ code: initial = '' }) {
  const router = useRouter();
  const [code, setCode] = useState(initial);
  const [state, setState] = useState({ loading: Boolean(initial), result: null, error: '' });

  useEffect(() => {
    if (!initial) return;
    let live = true;
    fetch(`${API_URL}/api/certificates/verify/${encodeURIComponent(initial)}`)
      .then(async (r) => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .then(({ ok, body }) => live && setState({ loading: false, result: ok ? body : null, error: ok ? '' : body.error || 'Not found' }))
      .catch(() => live && setState({ loading: false, result: null, error: 'Could not reach the server. Please try again.' }));
    return () => { live = false; };
  }, [initial]);

  const r = state.result;
  return (
    <section className="bg-neutral-50 py-16">
      <div className="container-x max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950">Verify a certificate</h1>
        <p className="mt-2 text-slate-600">Enter the verification code printed on an INTERNINFOTECH certificate.</p>
        <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) router.push(`/verify/${code.trim().toUpperCase()}`); }}>
          <input className="input flex-1 font-mono uppercase" placeholder="e.g. 607737FC1205" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn-primary">Verify</button>
        </form>
        {state.loading && <p className="mt-8 text-slate-500">Checking…</p>}
        {state.error && <div className="mt-8 rounded-md bg-red-50 p-5 text-red-800 ring-1 ring-red-200"><p className="font-semibold">Not verified</p><p className="text-sm">{state.error}. Check the code and try again.</p></div>}
        {r && (
          <div className="mt-8 rounded-md bg-white p-6 shadow-xl ring-1 ring-emerald-200">
            <p className="flex items-center gap-2 font-semibold text-emerald-700"><span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-600 text-sm text-white">✓</span> Genuine certificate</p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              {[['Awarded to', r.name], ['Enrollment no.', r.enrollmentNo], ['Exam', r.exam], ['Course', r.course], ['Score', `${r.percent}%`],
                ['Issued on', new Date(r.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })], ['Certificate no.', r.certNo]]
                .filter(([, v]) => v).map(([k, v]) => (
                  <div key={k}><dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{k}</dt><dd className="font-semibold text-neutral-950">{v}</dd></div>
                ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
