'use client';
import { useState } from 'react';
import { api, fmtDateTime } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, withUser } from '@/components/portal/ui';

function IntegrationsPage() {
  const { data, error, loading, reload } = useApi('/admin/integrations');
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const test = async (source) => {
    try {
      const lead = await api('/admin/integrations/test-lead', { method: 'POST', body: { source } });
      setMsg({ error: '', ok: `Test lead "${lead.name}" created and auto-assigned. Check Leads.` });
      reload();
    } catch (e) { setMsg({ error: e.message, ok: '' }); }
  };
  if (loading && !data) return <Loading />;
  return (
    <>
      <PageHeader title="Integrations" subtitle="Where leads come from, how students are notified, and where files are stored." />
      <div className="mb-4 space-y-2"><Alert>{error || msg.error}</Alert><Alert tone="success">{msg.ok}</Alert></div>
      <div className="grid gap-4 lg:grid-cols-2">
        {data?.integrations.map((i) => (
          <div key={i.key} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold text-neutral-950">{i.name}</h2>
              {i.live ? <span className="badge bg-emerald-100 text-emerald-700">Connected</span> : <span className="badge bg-amber-100 text-amber-700">Test mode</span>}
            </div>
            {i.url && <p className="mt-3 text-xs text-slate-500">Webhook URL<br /><code className="mt-1 block rounded bg-slate-100 px-2 py-1 text-slate-700 select-all">{i.url}</code></p>}
            <p className="mt-3 text-xs text-slate-500">Settings needed in <code>backend/.env</code>: {i.needs.join(', ')}</p>
            {i.key === 'WHATSAPP' && <p className="mt-2 text-xs text-slate-500">Sending number: <span className="font-semibold text-slate-700">{data.whatsappSender ? `+${data.whatsappSender.replace(/^\+/, '')}` : 'not set (WHATSAPP_BUSINESS_NUMBER)'}</span></p>}
            {!['EMAIL', 'S3'].includes(i.key) && <button className="btn-outline btn-sm mt-4" onClick={() => test(i.key)}>Create a test lead</button>}
          </div>
        ))}
        <div className="card p-5">
          <h2 className="font-semibold text-neutral-950">Website enquiry forms</h2>
          <span className="badge mt-2 bg-emerald-100 text-emerald-700">Connected</span>
          <p className="mt-3 text-xs text-slate-500">Individual, College and Company enquiries from the public site arrive here automatically.</p>
          <button className="btn-outline btn-sm mt-4" onClick={() => test('WEBSITE')}>Create a test lead</button>
        </div>
      </div>
      <section className="card mt-6 p-5">
        <h2 className="font-semibold text-neutral-950">WhatsApp message templates</h2>
        <p className="mt-1 text-xs text-slate-500">WhatsApp only lets a business message a student first with a template Meta has approved. Create these in Meta Business Manager, then put the template names in <code>backend/.env</code>. Until then, messages go as plain text, which WhatsApp only delivers to students who messaged you in the last 24 hours.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data?.templates.map((t) => (
            <li key={t.key} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm">
              <span><span className="capitalize">{t.label}</span><code className="block text-xs text-slate-400">{t.key}</code></span>
              {t.set ? <span className="badge bg-emerald-100 text-emerald-700">Set</span> : <span className="badge bg-amber-100 text-amber-700">Not set</span>}
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="card">
          <h2 className="border-b border-slate-100 p-4 font-semibold text-neutral-950">Recent webhook events</h2>
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto text-sm">
            {data?.events.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 p-3">
                <span>{e.source} {e.leadId && <span className="text-slate-500">→ lead #{e.leadId}</span>}{e.error && <span className="block text-xs text-red-600">{e.error}</span>}</span>
                <span className="text-xs text-slate-400">{fmtDateTime(e.createdAt)}</span>
              </li>
            ))}
            {!data?.events.length && <li className="p-3 text-slate-400">None yet.</li>}
          </ul>
        </section>
        <section className="card">
          <h2 className="border-b border-slate-100 p-4 font-semibold text-neutral-950">Recent WhatsApp & email messages</h2>
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto text-sm">
            {data?.messages.map((m) => (
              <li key={m.id} className="flex justify-between gap-3 p-3">
                <span>{m.channel} to {m.recipient} <span className="text-slate-500">· {m.subject}</span>
                  <span className={`ml-2 badge ${m.status === 'FAILED' ? 'bg-red-100 text-red-700' : m.mock ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{m.mock ? 'test mode' : m.status.toLowerCase()}</span>
                  {m.error && <span className="block text-xs text-red-600">{m.error}</span>}
                </span>
                <span className="text-xs text-slate-400">{fmtDateTime(m.createdAt)}</span>
              </li>
            ))}
            {!data?.messages.length && <li className="p-3 text-slate-400">None yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}

export default withUser(IntegrationsPage);
