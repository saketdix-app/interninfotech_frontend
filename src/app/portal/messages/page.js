'use client';
import { useState } from 'react';
import { fmtDateTime } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Empty, withUser } from '@/components/portal/ui';
import Composer from '@/components/portal/Composer';

function MessagesPage() {
  const [n, setN] = useState(0);
  const { data, error, loading, reload } = useApi('/broadcasts', n);
  const [open, setOpen] = useState(false);
  const [ok, setOk] = useState('');
  const pending = data?.some((b) => b.status === 'SENDING');
  return (
    <>
      <PageHeader title="Messages" subtitle="Send an announcement to all students, whole batches or selected students by WhatsApp, email and the portal.">
        <button className="btn-primary" onClick={() => setOpen(true)}>+ New message</button>
      </PageHeader>
      <div className="mb-4 space-y-2"><Alert>{error}</Alert><Alert tone="success">{ok}</Alert></div>
      {pending && <button className="btn-outline btn-sm mb-3" onClick={reload}>Refresh delivery counts</button>}
      {loading && !data ? <Loading /> : !data?.length ? <Empty>No messages sent yet.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Message</th><th>Sent to</th><th>By</th><th>Delivered</th><th>When</th></tr></thead>
            <tbody>
              {data.map((b) => (
                <tr key={b.id}>
                  <td><p className="font-medium">{b.subject}</p><p className="max-w-md truncate text-xs text-slate-500">{b.message}</p></td>
                  <td className="text-sm">{b.recipients} student{b.recipients === 1 ? '' : 's'}<p className="text-xs text-slate-500">{b.audience.type === 'ALL' ? 'All students' : b.audience.type === 'BATCHES' ? `${b.audience.batchIds.length} batch(es)` : 'Selected'}</p></td>
                  <td className="text-sm">{b.createdBy.name}</td>
                  <td className="text-xs">
                    {b.status === 'SENDING' ? <span className="badge bg-amber-100 text-amber-700">Sending…</span> : <>
                      {b.channels.includes('WHATSAPP') && <div>WhatsApp: {b.whatsappSent}</div>}
                      {b.channels.includes('EMAIL') && <div>Email: {b.emailSent}</div>}
                      {b.channels.includes('PORTAL') && <div>Portal: {b.recipients}</div>}
                      {b.failed > 0 && <div className="text-red-600">Failed: {b.failed}</div>}
                    </>}
                  </td>
                  <td className="text-xs text-slate-500">{fmtDateTime(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <Composer onClose={() => setOpen(false)} onSent={(b) => { setOpen(false); setOk(`Sending "${b.subject}" to ${b.recipients} students.`); setTimeout(() => setN((x) => x + 1), 1500); }} />}
    </>
  );
}

export default withUser(MessagesPage);
