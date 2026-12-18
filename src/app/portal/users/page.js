'use client';
import { useState } from 'react';
import { api, fmtDate } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/auth';
import { useApi, PageHeader, Loading, Alert, Empty, Modal, Field, StatusBadge, withUser } from '@/components/portal/ui';

const ROLES = Object.keys(ROLE_LABEL);
const STAFF_ROLES = ROLES.filter((r) => r !== 'STUDENT');
const ROLE_HINT = {
  ADMIN: 'Everything, including users and the activity log',
  TELECALLER: 'Calls leads assigned to them',
  COUNSELLOR: 'Counsels and enrolls leads, adds students to batches',
  ACCOUNTS: 'Fees, payments, receipts, due dates',
  FACULTY: 'Their batches and study material',
  SALES: 'Sees all leads',
  MARKETING: 'Sees all leads and integrations',
  EXAM_COORDINATOR: 'Creates, schedules and marks online exams; issues certificates',
  TPO: 'Training & placement: sees certified students, schedules interviews, records selected / rejected',
};
const rolesOfU = (u) => (u.roles?.length ? u.roles : [u.role]);

function UsersPage() {
  const [filters, setFilters] = useState({ status: '', role: '', q: '' });
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { data, error, loading, reload } = useApi(`/users?${qs}`);
  const { data: pending, reload: reloadPending } = useApi('/users?status=PENDING');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');

  const update = async (id, body) => {
    try { setErr(''); await api(`/users/${id}`, { method: 'PATCH', body }); reload(); reloadPending(); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <PageHeader title="Users & approvals" subtitle="Approve staff sign-ups, give people one or more roles, and disable accounts.">
        <button className="btn-primary" onClick={() => setAdding(true)}>+ Add user</button>
      </PageHeader>
      <Alert>{error || err}</Alert>
      {pending?.length > 0 && (
        <section className="card mb-6 border-amber-300">
          <h2 className="border-b border-slate-100 p-4 font-semibold text-amber-700">Waiting for approval ({pending.length})</h2>
          <ul className="divide-y divide-slate-100">
            {pending.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div><p className="font-medium">{u.name} {rolesOfU(u).map((r) => <span key={r} className="badge mr-1 bg-brand-100 text-brand-800">{ROLE_LABEL[r]}</span>)}</p><p className="text-xs text-slate-500">{u.email} · {u.phone} · signed up {fmtDate(u.createdAt)}</p></div>
                <div className="flex gap-2">
                  <button className="btn-outline btn-sm" onClick={() => setEditing(u)}>Change roles</button>
                  <button className="btn-primary btn-sm" onClick={() => update(u.id, { status: 'ACTIVE' })}>Approve</button>
                  <button className="btn-outline btn-sm" onClick={() => update(u.id, { status: 'DISABLED' })}>Reject</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <input className="input" placeholder="Search" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <select className="input" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}>
          <option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option><option value="ACTIVE">Active</option><option value="PENDING">Pending</option><option value="DISABLED">Disabled</option>
        </select>
      </div>
      {loading && !data ? <Loading /> : !data?.length ? <Empty>No users.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>User</th><th>Roles</th><th>Status</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email} · {u.phone}</p></td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1">
                      {rolesOfU(u).map((r, i) => (
                        <span key={r} className={`badge ${i === 0 ? 'bg-brand-500 text-white' : 'bg-brand-100 text-brand-800'}`} title={i === 0 ? 'Main role' : 'Extra role'}>{ROLE_LABEL[r]}</span>
                      ))}
                      {u.role !== 'STUDENT' && <button className="btn-ghost btn-sm text-brand-700" onClick={() => setEditing(u)}>Edit</button>}
                    </div>
                  </td>
                  <td><StatusBadge status={u.status} /></td>
                  <td className="text-xs">{fmtDate(u.createdAt)}</td>
                  <td className="text-right">
                    {u.status === 'ACTIVE'
                      ? <button className="btn-ghost btn-sm text-red-600" onClick={() => update(u.id, { status: 'DISABLED' })}>Disable</button>
                      : <button className="btn-ghost btn-sm text-emerald-700" onClick={() => update(u.id, { status: 'ACTIVE' })}>Activate</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && <AddUser onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {editing && <EditRoles user={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); reloadPending(); }} />}
    </>
  );
}

// Pick one or more roles. The first one ticked is the main role (badge colour, home screen).
function RolePicker({ value, onChange, allowStudent }) {
  const toggle = (r) => {
    if (r === 'STUDENT') return onChange(value.includes('STUDENT') ? [] : ['STUDENT']);
    const base = value.filter((x) => x !== 'STUDENT');
    onChange(base.includes(r) ? base.filter((x) => x !== r) : [...base, r]);
  };
  const list = allowStudent ? [...STAFF_ROLES, 'STUDENT'] : STAFF_ROLES;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {list.map((r) => {
        const on = value.includes(r);
        return (
          <label key={r} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-sm transition ${on ? 'border-brand-400 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <input type="checkbox" className="mt-0.5" checked={on} onChange={() => toggle(r)} />
            <span>
              <span className="font-medium text-neutral-950">{ROLE_LABEL[r]}</span>
              {on && value[0] === r && value.length > 1 && <span className="ml-1 text-[11px] text-brand-700">(main)</span>}
              <span className="block text-xs text-slate-500">{r === 'STUDENT' ? 'Learner account (cannot be combined)' : ROLE_HINT[r]}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

function EditRoles({ user, onClose, onSaved }) {
  const [roles, setRoles] = useState(rolesOfU(user));
  const [err, setErr] = useState('');
  async function save(e) {
    e.preventDefault();
    if (!roles.length) return setErr('Pick at least one role');
    try { await api(`/users/${user.id}`, { method: 'PATCH', body: { roles } }); onSaved(); } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title={`Roles for ${user.name}`} wide>
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm text-slate-500">Tick every job this person does. They get the menus and rights of all ticked roles. A tele caller who is also a counsellor sees both sets of leads and gets new leads in both queues.</p>
        <RolePicker value={roles} onChange={setRoles} />
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save roles</button>
        </div>
      </form>
    </Modal>
  );
}

function AddUser({ onClose, onSaved }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', roles: ['TELECALLER'] });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function save(e) {
    e.preventDefault();
    if (!f.roles.length) return setErr('Pick at least one role');
    try { await api('/users', { method: 'POST', body: f }); onSaved(); } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title="Add user" wide>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
        <Field label="Email"><input className="input" type="email" required value={f.email} onChange={set('email')} /></Field>
        <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Temporary password"><input className="input" required minLength={8} value={f.password} onChange={set('password')} /></Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-medium text-slate-700">Roles <span className="font-normal text-slate-500">(tick one or more)</span></p>
          <RolePicker value={f.roles} onChange={(roles) => setF({ ...f, roles })} allowStudent />
        </div>
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Create user</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(UsersPage);
