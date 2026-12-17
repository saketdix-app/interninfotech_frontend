'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, inr } from '@/lib/api';
import { useAuth, hasRole, facultyOnly } from '@/lib/auth';
import { useApi, PageHeader, Loading, Alert, Empty, Modal, Field, withUser } from '@/components/portal/ui';
import Composer from '@/components/portal/Composer';
import { StudentPanel } from '@/components/portal/QuickPanels';
import { useSort, SortTh, SavedFilters, exportCsv } from '@/lib/table';
import { toast } from '@/lib/toast';

function StudentsPage() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [feeStatus, setFeeStatus] = useState('');
  const [batchId, setBatchId] = useState('');
  const [n, setN] = useState(0);
  const { data, error, loading } = useApi(`/students?q=${encodeURIComponent(q)}&feeStatus=${feeStatus}${batchId ? `&batchId=${batchId}` : ''}`, n);
  const { data: batches } = useApi('/batches?active=1');
  const [picked, setPicked] = useState([]);
  const [assigning, setAssigning] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const [ok, setOk] = useState('');
  const [panel, setPanel] = useState(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('feeStatus')) setFeeStatus(p.get('feeStatus'));
    if (p.get('batchId')) setBatchId(p.get('batchId'));
  }, []);
  const showFees = !facultyOnly(user);
  const canOpen = hasRole(user, 'ADMIN', 'ACCOUNTS', 'COUNSELLOR');
  const { sorted: rows, sort, toggle: onSort } = useSort(data, undefined, {
    fees: (r) => r.fees?.net, paid: (r) => r.fees?.paid, balance: (r) => r.fees?.balance, courses: (r) => r.courses.join(', '), batches: (r) => r.batches.map((b) => b.name).join(', '),
  });
  const COLS = [['Enrollment no.', (r) => r.enrollmentNo], ['Name', (r) => r.name], ['Email', (r) => r.email], ['Phone', (r) => r.phone], ['Courses', (r) => r.courses.join(' | ')], ['Batches', (r) => r.batches.map((b) => b.name).join(' | ')],
    ...(showFees ? [['Net fee', (r) => r.fees.net], ['Paid', (r) => r.fees.paid], ['Balance', (r) => r.fees.balance], ['Overdue', (r) => r.fees.overdue]] : [])];
  const doExport = (list, name) => { exportCsv(name, COLS, list); toast(`Exported ${list.length} student${list.length === 1 ? '' : 's'}`); };
  const allShown = rows.length > 0 && rows.every((s) => picked.includes(s.id));
  const toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const toggleAll = () => setPicked(allShown ? picked.filter((id) => !rows.some((s) => s.id === id)) : [...new Set([...picked, ...rows.map((s) => s.id)])]);

  return (
    <>
      <PageHeader title="Students" subtitle="Tick students to add them to a batch or send them a message.">
        <button className="btn-outline" onClick={() => setMessaging(true)}>Message students</button>
        {hasRole(user, 'ADMIN', 'ACCOUNTS') && <Link href="/portal/students/import" className="btn-primary">Upload students</Link>}
      </PageHeader>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-4">
        <input className="input sm:col-span-2" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
          <option value="">All batches</option>
          {batches?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        {showFees && (
          <select className="input" value={feeStatus} onChange={(e) => setFeeStatus(e.target.value)}>
            <option value="">All fee statuses</option>
            <option value="due">Balance due</option>
            <option value="overdue">Overdue (past due date)</option>
            <option value="clear">Fully paid</option>
          </select>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-4">
          <SavedFilters listKey="students" current={{ q, feeStatus, batchId }} isEmpty={!q && !feeStatus && !batchId}
            onApply={(f) => { setQ(f.q || ''); setFeeStatus(f.feeStatus || ''); setBatchId(f.batchId || ''); }} />
          <button className="btn-ghost btn-sm" onClick={() => doExport(rows, 'students.csv')} disabled={!rows.length}>⇩ Export CSV</button>
        </div>
      </div>
      {picked.length > 0 && (
        <div className="anim-pop sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-3 rounded-md bg-neutral-950 px-4 py-3 text-sm text-white shadow-lg">
          <span className="font-semibold">{picked.length} selected</span>
          <button className="btn-primary btn-sm" onClick={() => setAssigning(true)}>Add to batch</button>
          <button className="btn btn-sm bg-white text-neutral-950 hover:bg-slate-100" onClick={() => setMessaging(true)}>Send message</button>
          <button className="btn btn-sm bg-white/10 text-white hover:bg-white/20" onClick={() => doExport(rows.filter((r) => picked.includes(r.id)), 'students-selected.csv')}>Export selected</button>
          <button className="ml-auto text-neutral-300 hover:text-white" onClick={() => setPicked([])}>Clear selection</button>
        </div>
      )}
      <div className="mb-4 space-y-2"><Alert>{error}</Alert><Alert tone="success">{ok}</Alert></div>
      {loading && !data ? <Loading /> : !rows.length ? <Empty action={hasRole(user, 'ADMIN', 'ACCOUNTS') && !q && !feeStatus && !batchId ? <Link href="/portal/students/import" className="btn-primary btn-sm">Upload students</Link> : null}>No students found.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr>
              <th className="w-8"><input type="checkbox" aria-label="Select all" checked={allShown} onChange={toggleAll} /></th>
              <SortTh label="Student" k="name" sort={sort} onSort={onSort} /><SortTh label="Course" k="courses" sort={sort} onSort={onSort} /><SortTh label="Batches" k="batches" sort={sort} onSort={onSort} /><th>Alerts</th>
              {showFees && <><SortTh label="Net fee" k="fees" sort={sort} onSort={onSort} /><SortTh label="Paid" k="paid" sort={sort} onSort={onSort} /><SortTh label="Balance" k="balance" sort={sort} onSort={onSort} /></>}
            </tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className={`${canOpen ? 'cursor-pointer' : ''} ${picked.includes(s.id) ? 'bg-brand-50' : 'hover:bg-slate-50'}`} onClick={(e) => { if (canOpen && !e.target.closest('a,button,input,select')) setPanel(s.id); }}>
                  <td><input type="checkbox" aria-label={`Select ${s.name}`} checked={picked.includes(s.id)} onChange={() => toggle(s.id)} /></td>
                  <td>
                    {canOpen ? <button type="button" onClick={() => setPanel(s.id)} className="text-left font-semibold text-neutral-950 hover:text-brand-700">{s.name}</button> : <span className="font-semibold">{s.name}</span>}
                    <div className="text-xs text-slate-500">{s.enrollmentNo && <span className="font-mono font-semibold text-brand-700">{s.enrollmentNo}</span>}{s.enrollmentNo && ' · '}{s.email} · {s.phone}</div>
                  </td>
                  <td className="text-sm">{s.courses.join(', ') || '-'}</td>
                  <td className="text-xs">{s.batches.map((b) => <span key={b.id} className={`mr-1 mb-1 inline-block badge ${b.isActive ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-500'}`}>{b.name}</span>)}{!s.batches.length && '-'}</td>
                  <td className="text-xs whitespace-nowrap text-slate-500">{s.whatsapp ? 'WhatsApp ✓' : 'WhatsApp –'}<br />{s.emailOn ? 'Email ✓' : 'Email –'}</td>
                  {showFees && <>
                    <td>{inr(s.fees.net)}</td>
                    <td className="text-emerald-700">{inr(s.fees.paid)}</td>
                    <td className={s.fees.balance > 0 ? 'font-semibold text-amber-700' : 'text-emerald-700'}>{s.fees.balance > 0 ? inr(s.fees.balance) : s.fees.net > 0 ? 'Paid' : '-'}
                      {s.fees.overdue > 0 && <span className="mt-0.5 block w-fit rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">{inr(s.fees.overdue)} overdue</span>}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <StudentPanel id={panel} onClose={() => setPanel(null)} onChanged={() => setN((x) => x + 1)} />
      {assigning && <AssignBatch studentIds={picked} batches={batches || []} onClose={() => setAssigning(false)}
        onDone={(m) => { setAssigning(false); setPicked([]); setOk(m); setN((x) => x + 1); }} />}
      {messaging && <Composer studentIds={picked} onClose={() => setMessaging(false)} onSent={(b) => { setMessaging(false); setOk(`Sending "${b.subject}" to ${b.recipients} students. See Messages for delivery counts.`); }} />}
    </>
  );
}

function AssignBatch({ studentIds, batches, onClose, onDone }) {
  const { user } = useAuth();
  const mine = facultyOnly(user) ? batches.filter((b) => b.faculty?.id === user.id) : batches;
  const [batchId, setBatchId] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api(`/batches/${batchId}/students`, { method: 'POST', body: { studentIds } });
      const name = mine.find((b) => String(b.id) === batchId)?.name;
      onDone(r.added
        ? `Added ${r.added} student${r.added === 1 ? '' : 's'} to "${name}"${r.alreadyInBatch ? ` (${r.alreadyInBatch} were already in it)` : ''}. They have been notified.`
        : `All selected students are already in "${name}".`);
    } catch (e2) { setErr(e2.message); setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={`Add ${studentIds.length} student${studentIds.length === 1 ? '' : 's'} to a batch`}>
      <form onSubmit={save} className="space-y-3">
        <Field label="Batch">
          <select className="input" required value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="">Select an active batch</option>
            {mine.map((b) => <option key={b.id} value={b.id}>{b.name}{b.course ? ` (${b.course.title})` : ''}</option>)}
          </select>
        </Field>
        <p className="text-xs text-slate-500">Students get a portal notification, plus email and WhatsApp if they have turned those on.</p>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy || !batchId}>{busy ? 'Adding…' : 'Add to batch'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(StudentsPage);
