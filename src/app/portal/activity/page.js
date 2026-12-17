'use client';
import { useState } from 'react';
import Link from 'next/link';
import { API_URL, getToken, fmtDateTime } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/auth';
import { useApi, PageHeader, Loading, Alert, Empty, Field, withUser } from '@/components/portal/ui';

const AREAS = [
  ['', 'All areas'], ['batch', 'Batches'], ['content', 'Study material'], ['lead', 'Leads'], ['payment', 'Payments'],
  ['fees', 'Fee due dates'], ['enrollment', 'Enrollments'], ['receipt', 'Receipts'], ['broadcast', 'Messages'],
  ['user', 'Users & approvals'], ['auth', 'Sign-ins'], ['profile', 'Profiles'], ['courses', 'Courses'],
];
const LINKS = { batch: (id) => `/portal/batches/${id}`, lead: (id) => `/portal/leads/${id}`, student: (id) => `/portal/students/${id}` };
const TONE = { deactivate: 'bg-red-100 text-red-700', delete: 'bg-red-100 text-red-700', login_failed: 'bg-red-100 text-red-700', disabled: 'bg-red-100 text-red-700', activate: 'bg-emerald-100 text-emerald-700', approved: 'bg-emerald-100 text-emerald-700', paid: 'bg-emerald-100 text-emerald-700', create: 'bg-sky-100 text-sky-700' };
const tone = (a) => TONE[a.split('.')[1]] || 'bg-slate-100 text-slate-600';

function ActivityPage() {
  const blank = { search: '', userId: '', role: '', action: '', from: '', to: '' };
  const [f, setF] = useState(blank);
  const [page, setPage] = useState(1);
  const qs = new URLSearchParams(Object.entries({ ...f, page, pageSize: 50 }).filter(([, v]) => v)).toString();
  const { data, error, loading } = useApi(`/audit?${qs}`);
  const { data: facets } = useApi('/audit/facets');
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const exportCsv = async () => {
    const res = await fetch(`${API_URL}/api/audit/export?${qs}`, { headers: { Authorization: `Bearer ${getToken()}` } });
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a'); a.href = url; a.download = 'activity-log.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  return (
    <>
      <PageHeader title="Activity log" subtitle="Every change made in the system: who did it, what changed and when.">
        <button className="btn-outline" onClick={exportCsv}>Export CSV</button>
      </PageHeader>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <Field label="Search" className="lg:col-span-2"><input className="input" placeholder="Name, batch, student, receipt…" value={f.search} onChange={set('search')} /></Field>
        <Field label="Person">
          <select className="input" value={f.userId} onChange={set('userId')}>
            <option value="">Anyone</option>
            {facets?.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({ROLE_LABEL[u.role] || u.role})</option>)}
          </select>
        </Field>
        <Field label="Role">
          <select className="input" value={f.role} onChange={set('role')}>
            <option value="">Any role</option>
            {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Area">
          <select className="input" value={f.action} onChange={set('action')}>{AREAS.map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select>
        </Field>
        <Field label="Exact action">
          <select className="input" value={f.action} onChange={set('action')}>
            <option value="">Any</option>
            {facets?.actions.map((a) => <option key={a.action} value={a.action}>{a.action} ({a.count})</option>)}
          </select>
        </Field>
        <Field label="From"><input className="input" type="date" value={f.from} onChange={set('from')} /></Field>
        <Field label="To"><input className="input" type="date" value={f.to} onChange={set('to')} /></Field>
        <div className="flex items-end lg:col-span-4">
          <button className="btn-ghost btn-sm" onClick={() => { setF(blank); setPage(1); }}>Clear filters</button>
          {data && <span className="ml-auto text-sm text-slate-500">{data.total.toLocaleString('en-IN')} entries</span>}
        </div>
      </div>
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !data?.items.length ? <Empty>No activity matches these filters.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>What happened</th></tr></thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td className="text-xs whitespace-nowrap text-slate-500">{fmtDateTime(a.createdAt)}</td>
                  <td className="text-sm whitespace-nowrap">{a.userName || 'System'}<div className="text-xs text-slate-400">{ROLE_LABEL[a.userRole] || a.userRole || ''}</div></td>
                  <td><span className={`badge ${tone(a.action)}`}>{a.action}</span></td>
                  <td className="text-sm">
                    {LINKS[a.entity] && a.entityId ? <Link href={LINKS[a.entity](a.entityId)} className="hover:text-brand-700 hover:underline">{a.summary}</Link> : a.summary}
                    {a.details && Object.keys(a.details).length > 0 && (
                      <details className="mt-1 text-xs text-slate-500"><summary className="cursor-pointer">Details</summary><pre className="mt-1 max-w-xl overflow-x-auto rounded bg-slate-50 p-2 whitespace-pre-wrap">{JSON.stringify(a.details, null, 2)}</pre></details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 p-3 text-sm">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>
            <span className="text-slate-500">Page {page} of {pages}</span>
            <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older →</button>
          </div>
        </div>
      )}
    </>
  );
}

export default withUser(ActivityPage);
