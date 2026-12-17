'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { api, fmtDate } from '@/lib/api';
import ContentItem from '@/components/portal/ContentItem';
import { useAuth, hasRole } from '@/lib/auth';
import { useApi, Loading, Alert, Empty, Modal, withUser } from '@/components/portal/ui';

function BatchDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: b, error, loading, reload } = useApi(`/batches/${id}`);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');
  if (loading && !b) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!b) return null;
  const canManage = hasRole(user, 'ADMIN', 'FACULTY');
  const canAdd = hasRole(user, 'ADMIN', 'FACULTY', 'COUNSELLOR', 'ACCOUNTS');
  const toggle = async () => {
    if (!confirm(b.isActive ? 'Deactivate this batch? Students will no longer see it or its material.' : 'Activate this batch?')) return;
    try { await api(`/batches/${id}/status`, { method: 'PATCH', body: { isActive: !b.isActive } }); setErr(''); reload(); } catch (e) { setErr(e.message); }
  };

  const remove = async (sid) => {
    if (!confirm('Remove this student from the batch?')) return;
    try { await api(`/batches/${id}/students/${sid}`, { method: 'DELETE' }); reload(); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <Link href="/portal/batches" className="text-sm text-brand-700">← Batches</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-neutral-950">{b.name}</h1>
            <span className={`badge ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{b.isActive ? 'Active' : 'Inactive'}</span>
          </div>
          <p className="text-sm text-slate-500">{b.course?.title} · Faculty: {b.faculty?.name || '-'} · {b.timing || 'Timing not set'} · Starts {fmtDate(b.startDate)}</p>
          {b.createdBy && <p className="text-xs text-slate-400">Created by {b.createdBy.name} on {fmtDate(b.createdAt)}</p>}
        </div>
        {canAdd && <button className={b.isActive ? 'btn-outline text-red-600' : 'btn-primary'} onClick={toggle}>{b.isActive ? 'Deactivate batch' : 'Activate batch'}</button>}
      </div>
      {!b.isActive && <div className="mb-4"><Alert tone="warning">This batch is inactive. Students can&apos;t see it, and you can&apos;t add students or material until it is activated.</Alert></div>}
      <Alert>{err}</Alert>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <h2 className="font-semibold text-neutral-950">Students ({b.students.length})</h2>
            {canAdd && b.isActive && <button className="btn-primary btn-sm" onClick={() => setAdding(true)}>+ Add students</button>}
          </div>
          {b.students.length === 0 ? <div className="p-4"><Empty>No students in this batch yet.</Empty></div> : (
            <table className="table">
              <tbody>
                {b.students.map(({ student: s, joinedAt }) => (
                  <tr key={s.id}>
                    <td><div className="font-medium">{s.name}</div><div className="text-xs text-slate-500">{s.email} · {s.phone}</div></td>
                    <td className="text-xs text-slate-500">Joined {fmtDate(joinedAt)}</td>
                    <td className="text-right">{canAdd && <button className="btn-ghost btn-sm text-red-600" onClick={() => remove(s.id)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <h2 className="font-semibold text-neutral-950">Study material ({b.contents.length})</h2>
            {canManage && <Link href="/portal/content" className="btn-outline btn-sm">Upload / assign</Link>}
          </div>
          <ul className="divide-y divide-slate-100">
            {b.contents.map(({ content: c }) => (
              <ContentItem key={c.id} c={c} onError={setErr} meta={`${c.uploadedBy.name} · ${fmtDate(c.createdAt)}`} />
            ))}
            {!b.contents.length && <li className="p-4 text-sm text-slate-400">Nothing shared yet.</li>}
          </ul>
        </section>
      </div>
      {adding && <AddStudents batchId={id} onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload(); }} />}
    </>
  );
}

function AddStudents({ batchId, onClose, onDone }) {
  const [q, setQ] = useState('');
  const { data, loading } = useApi(`/students?notInBatch=${batchId}&status=ACTIVE&q=${encodeURIComponent(q)}`);
  const [picked, setPicked] = useState([]);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const list = data || [];
  const allShown = list.length > 0 && list.every((s) => picked.includes(s.id));
  const toggleAll = () => setPicked(allShown ? picked.filter((id) => !list.some((s) => s.id === id)) : [...new Set([...picked, ...list.map((s) => s.id)])]);
  const save = async () => {
    setSaving(true);
    try { await api(`/batches/${batchId}/students`, { method: 'POST', body: { studentIds: picked } }); onDone(); } catch (e) { setErr(e.message); setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title="Add students to batch" wide>
      <input className="input" placeholder="Search students by name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <div className="mt-3 flex items-center justify-between text-sm">
        <label className="flex items-center gap-2 font-medium"><input type="checkbox" checked={allShown} onChange={toggleAll} disabled={!list.length} /> Select all shown ({list.length})</label>
        <span className="text-slate-500">{picked.length} selected</span>
      </div>
      <ul className="mt-2 max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {list.map((s) => (
          <li key={s.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50">
              <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} />
              <span className="min-w-0 flex-1"><span className="font-medium">{s.name}</span> <span className="text-xs text-slate-500">{s.email} · {s.phone}</span>
                {s.batches.length > 0 && <span className="block text-xs text-slate-400">Also in: {s.batches.map((b) => b.name).join(', ')}</span>}
              </span>
              <span className="text-xs text-slate-400">{s.whatsapp ? 'WhatsApp ✓' : ''}</span>
            </label>
          </li>
        ))}
        {!list.length && <li className="p-3 text-sm text-slate-400">{loading ? 'Loading…' : 'No students left to add.'}</li>}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Each student gets a portal notification, plus email and WhatsApp if they have turned those on.</p>
      <Alert>{err}</Alert>
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={!picked.length || saving} onClick={save}>{saving ? 'Adding…' : `Add ${picked.length || ''} student${picked.length === 1 ? '' : 's'}`}</button>
      </div>
    </Modal>
  );
}

export default withUser(BatchDetail);
