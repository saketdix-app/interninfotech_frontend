'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { api, fmtDateTime, titleCase } from '@/lib/api';
import { useAuth, hasRole } from '@/lib/auth';
import EnrollModal from '@/components/portal/EnrollModal';
import { useApi, Loading, Alert, Modal, Field, StatusBadge, withUser } from '@/components/portal/ui';

const ALL = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'NOT_INTERESTED', 'READY_FOR_COUNSELLING', 'COUNSELLING', 'LOST'];

function LeadDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: lead, error, loading, reload } = useApi(`/leads/${id}`);
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [status, setStatus] = useState({ value: '', note: '' });
  const [fu, setFu] = useState({ note: '', outcome: '', scheduledAt: '' });
  const [enrolling, setEnrolling] = useState(false);

  if (loading && !lead) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!lead) return null;

  const choices = ALL;
  const closed = lead.status === 'ENROLLED';

  const run = async (fn, ok) => {
    setMsg({ error: '', ok: '' });
    try { await fn(); setMsg({ error: '', ok }); reload(); } catch (e) { setMsg({ error: e.message, ok: '' }); }
  };

  const changeStatus = (e) => {
    e.preventDefault();
    if (!status.value) return;
    run(() => api(`/leads/${id}`, { method: 'PATCH', body: { status: status.value, note: status.note || undefined } }),
      status.value === 'READY_FOR_COUNSELLING' ? 'Handed over to a counsellor.' : 'Status updated.')
      .then(() => setStatus({ value: '', note: '' }));
  };

  const addFollowUp = (e) => {
    e.preventDefault();
    run(() => api(`/leads/${id}/followups`, {
      method: 'POST', body: { note: fu.note, outcome: fu.outcome || undefined, scheduledAt: fu.scheduledAt ? new Date(fu.scheduledAt).toISOString() : undefined },
    }), 'Follow-up saved.').then(() => setFu({ note: '', outcome: '', scheduledAt: '' }));
  };

  const info = [
    ['Phone', lead.phone && <a href={`tel:${lead.phone}`} className="text-brand-700">{lead.phone}</a>],
    ['WhatsApp', lead.phone && <a href={`https://wa.me/${lead.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" rel="noreferrer" className="text-emerald-600">Open chat</a>],
    ['Email', lead.email && <a href={`mailto:${lead.email}`} className="text-brand-700">{lead.email}</a>],
    ['City', lead.city], ['Enquiry type', titleCase(lead.enquiryType)], ['Organization', lead.organization],
    ['Designation', lead.designation], ['Team / students', lead.teamSize], ['Interested in', lead.courseInterest],
    ['Source', titleCase(lead.source)], ['Campaign', lead.campaign], ['Created', fmtDateTime(lead.createdAt)],
    ['Tele caller', lead.telecaller?.name || 'Unassigned'], ['Counsellor', lead.counsellor?.name || '-'],
  ].filter(([, v]) => v);

  return (
    <>
      <Link href="/portal/leads" className="text-sm text-brand-700">← Back to leads</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-neutral-950">{lead.name}</h1>
          <StatusBadge status={lead.status} />
        </div>
        {!closed && (
          <button className="btn-primary" onClick={() => setEnrolling(true)}>Enroll as student</button>
        )}
        {closed && lead.enrolledStudent && (
          <span className="text-sm text-emerald-700">Enrolled as {lead.enrolledStudent.name} ({lead.enrolledStudent.email})</span>
        )}
      </div>
      <div className="mb-4 space-y-2"><Alert>{msg.error}</Alert><Alert tone="success">{msg.ok}</Alert></div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card p-5">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {info.map(([k, v]) => (
                <div key={k}><dt className="text-xs font-semibold text-slate-500 uppercase">{k}</dt><dd className="text-sm text-slate-800">{v}</dd></div>
              ))}
            </dl>
            {lead.message && <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">“{lead.message}”</p>}
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-neutral-950">Follow-ups</h2>
            {!closed && (
              <form onSubmit={addFollowUp} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="What happened?" className="sm:col-span-2">
                  <textarea className="input" rows={2} required value={fu.note} onChange={(e) => setFu({ ...fu, note: e.target.value })} placeholder="Called, discussed fees, asked to call back on Monday..." />
                </Field>
                <Field label="Outcome">
                  <select className="input" value={fu.outcome} onChange={(e) => setFu({ ...fu, outcome: e.target.value })}>
                    <option value="">Select</option>
                    {['Connected', 'Not reachable', 'Busy, call later', 'Interested', 'Visited centre', 'Demo booked', 'Needs fee details'].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </Field>
                <Field label="Next follow-up">
                  <input className="input" type="datetime-local" value={fu.scheduledAt} onChange={(e) => setFu({ ...fu, scheduledAt: e.target.value })} />
                </Field>
                <div className="sm:col-span-2"><button className="btn-primary">Save follow-up</button></div>
              </form>
            )}
            <ul className="mt-5 divide-y divide-slate-100">
              {lead.followUps.map((f) => (
                <li key={f.id} className="flex gap-3 py-3">
                  <input type="checkbox" className="mt-1" checked={f.completed} title="Mark done"
                    onChange={() => run(() => api(`/leads/${id}/followups/${f.id}`, { method: 'PATCH', body: { completed: !f.completed } }), '')} />
                  <div className="text-sm">
                    <p className={f.completed ? 'text-slate-400 line-through' : 'text-slate-800'}>{f.note}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {f.user.name} · {fmtDateTime(f.createdAt)}{f.outcome && ` · ${f.outcome}`}
                      {f.scheduledAt && <span className="font-semibold text-amber-700"> · Next: {fmtDateTime(f.scheduledAt)}</span>}
                    </p>
                  </div>
                </li>
              ))}
              {!lead.followUps.length && <li className="py-3 text-sm text-slate-400">No follow-ups yet.</li>}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          {!closed && (
            <form onSubmit={changeStatus} className="card space-y-3 p-5">
              <h2 className="font-semibold text-neutral-950">Move lead</h2>
              <select className="input" value={status.value} onChange={(e) => setStatus({ ...status, value: e.target.value })} required>
                <option value="">Choose new status</option>
                {choices.filter((s) => s !== lead.status).map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
              </select>
              <textarea className="input" rows={2} placeholder="Note (optional)" value={status.note} onChange={(e) => setStatus({ ...status, note: e.target.value })} />
              {status.value === 'READY_FOR_COUNSELLING' && <p className="text-xs text-violet-700">This lead will be assigned to a counsellor automatically.</p>}
              <button className="btn-dark w-full">Update status</button>
              <p className="text-xs text-slate-500">To mark the lead as enrolled, use <b>Enroll as student</b> at the top.</p>
            </form>
          )}
          {hasRole(user, 'ADMIN') && <Reassign lead={lead} onDone={reload} />}
          <div className="card p-5">
            <h2 className="font-semibold text-neutral-950">History</h2>
            <ol className="mt-4 space-y-4 border-l border-slate-200 pl-4">
              {lead.activities.map((a) => (
                <li key={a.id} className="relative text-sm">
                  <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-brand-500" />
                  <p className="text-slate-800">{a.action}{a.toStatus && a.fromStatus && <> : {titleCase(a.fromStatus)} → <b>{titleCase(a.toStatus)}</b></>}</p>
                  {a.note && <p className="text-slate-600">“{a.note}”</p>}
                  <p className="text-xs text-slate-400">{a.user?.name || 'System'} · {fmtDateTime(a.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      {enrolling && <EnrollModal lead={lead} onClose={() => setEnrolling(false)} onDone={(m) => { setEnrolling(false); setMsg({ error: '', ok: m }); reload(); }} />}
    </>
  );
}

function Reassign({ lead, onDone }) {
  const { data: tcs } = useApi('/users/directory?role=TELECALLER');
  const { data: cs } = useApi('/users/directory?role=COUNSELLOR');
  const [err, setErr] = useState('');
  const save = async (body) => {
    try { setErr(''); await api(`/leads/${lead.id}/assign`, { method: 'POST', body }); onDone(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="card space-y-3 p-5">
      <h2 className="font-semibold text-neutral-950">Assignment (admin)</h2>
      <Field label="Tele caller">
        <select className="input" value={lead.telecallerId || ''} onChange={(e) => save({ telecallerId: e.target.value ? Number(e.target.value) : null })}>
          <option value="">Unassigned</option>
          {tcs?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </Field>
      <Field label="Counsellor">
        <select className="input" value={lead.counsellorId || ''} onChange={(e) => save({ counsellorId: e.target.value ? Number(e.target.value) : null })}>
          <option value="">Unassigned</option>
          {cs?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </Field>
      <Alert>{err}</Alert>
    </div>
  );
}

export default withUser(LeadDetail);
