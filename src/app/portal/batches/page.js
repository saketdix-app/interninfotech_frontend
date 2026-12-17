'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api, fmtDate } from '@/lib/api';
import { useAuth, hasRole, facultyOnly } from '@/lib/auth';
import { useApi, PageHeader, Loading, Alert, Empty, Modal, Field, withUser } from '@/components/portal/ui';

function BatchesPage() {
  const { user } = useAuth();
  const [show, setShow] = useState('');
  const { data, error, loading, reload } = useApi(`/batches${show ? `?active=${show}` : ''}`);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const canEdit = hasRole(user, 'ADMIN', 'FACULTY');
  const canToggle = hasRole(user, 'ADMIN', 'FACULTY', 'COUNSELLOR', 'ACCOUNTS');
  const toggle = async (b) => {
    if (!confirm(b.isActive ? `Deactivate "${b.name}"? Students will no longer see this batch or its material.` : `Activate "${b.name}"?`)) return;
    try { await api(`/batches/${b.id}/status`, { method: 'PATCH', body: { isActive: !b.isActive } }); setErr(''); reload(); } catch (e) { setErr(e.message); }
  };
  return (
    <>
      <PageHeader title={facultyOnly(user) ? 'My batches' : 'Batches'} subtitle="Open a batch to add students and see the material shared with it.">
        {canEdit && <button className="btn-primary" onClick={() => setEditing({})}>+ New batch</button>}
      </PageHeader>
      <div className="mb-4 flex gap-1">
        {[['', 'All'], ['1', 'Active'], ['0', 'Inactive']].map(([v, l]) => (
          <button key={l} onClick={() => setShow(v)} className={`rounded-full px-3 py-1 text-sm font-medium ${show === v ? 'bg-neutral-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>{l}</button>
        ))}
      </div>
      <Alert>{error || err}</Alert>
      {loading && !data ? <Loading /> : !data?.length ? <Empty>No batches yet.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((b) => (
            <div key={b.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/portal/batches/${b.id}`} className="text-lg font-bold text-neutral-950 hover:text-brand-700">{b.name}</Link>
                <span className={`badge ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{b.isActive ? 'Active' : 'Inactive'}</span>
              </div>
              <p className="text-sm text-slate-500">{b.course?.title || 'No course linked'}</p>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-xs text-slate-400">Faculty</dt><dd>{b.faculty?.name || '-'}</dd></div>
                <div><dt className="text-xs text-slate-400">Timing</dt><dd>{b.timing || '-'}</dd></div>
                <div><dt className="text-xs text-slate-400">Starts</dt><dd>{fmtDate(b.startDate)}</dd></div>
                <div><dt className="text-xs text-slate-400">Students / materials</dt><dd>{b._count.students} / {b._count.contents}</dd></div>
              </dl>
              <div className="mt-auto flex gap-2 pt-4">
                <Link href={`/portal/batches/${b.id}`} className="btn-outline btn-sm">Open</Link>
                {canEdit && <button className="btn-ghost btn-sm" onClick={() => setEditing(b)}>Edit</button>}
                {canToggle && (!facultyOnly(user) || b.faculty?.id === user.id) && (
                  <button className={`btn-sm ml-auto ${b.isActive ? 'btn-ghost text-red-600' : 'btn-primary'}`} onClick={() => toggle(b)}>{b.isActive ? 'Deactivate' : 'Activate'}</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <BatchForm batch={editing} isAdmin={hasRole(user, 'ADMIN')} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}

function BatchForm({ batch, isAdmin, onClose, onSaved }) {
  const { data: courses } = useApi('/courses');
  const { data: faculty } = useApi(isAdmin ? '/users/directory?role=FACULTY' : null);
  const d = (x) => (x ? new Date(x).toISOString().slice(0, 10) : '');
  const [f, setF] = useState({
    name: batch.name || '', courseId: batch.courseId || batch.course?.id || '', facultyId: batch.facultyId || batch.faculty?.id || '',
    startDate: d(batch.startDate), endDate: d(batch.endDate), timing: batch.timing || '', isActive: batch.isActive ?? true,
  });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function save(e) {
    e.preventDefault();
    const body = {
      name: f.name, timing: f.timing || null, isActive: f.isActive,
      courseId: f.courseId ? Number(f.courseId) : null,
      startDate: f.startDate || null, endDate: f.endDate || null,
      ...(isAdmin && { facultyId: f.facultyId ? Number(f.facultyId) : null }),
    };
    try {
      await api(batch.id ? `/batches/${batch.id}` : '/batches', { method: batch.id ? 'PATCH' : 'POST', body });
      onSaved();
    } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title={batch.id ? 'Edit batch' : 'New batch'}>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Batch name" className="sm:col-span-2"><input className="input" required value={f.name} onChange={set('name')} placeholder="e.g. DevOps Evening - Feb 2027" /></Field>
        <Field label="Course">
          <select className="input" value={f.courseId} onChange={set('courseId')}>
            <option value="">None</option>
            {courses?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
        {isAdmin && (
          <Field label="Faculty">
            <select className="input" value={f.facultyId} onChange={set('facultyId')}>
              <option value="">Unassigned</option>
              {faculty?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Start date"><input className="input" type="date" value={f.startDate} onChange={set('startDate')} /></Field>
        <Field label="End date"><input className="input" type="date" value={f.endDate} onChange={set('endDate')} /></Field>
        <Field label="Timing" className="sm:col-span-2"><input className="input" value={f.timing} onChange={set('timing')} placeholder="Mon-Fri 6:00-8:00 PM" /></Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.isActive} onChange={set('isActive')} /> Active</label>
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(BatchesPage);
