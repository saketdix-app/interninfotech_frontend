'use client';
// Slide-out panels to work on a student or a lead without leaving the list.
import Link from 'next/link';
import { useState } from 'react';
import { api, inr, titleCase, fmtDateTime } from '@/lib/api';
import { useAuth, hasRole } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useApi, SlideOver, StatusBadge, Field } from './ui';
import { Timeline } from './Insights';
import { Icon } from './icons';

const digits = (p = '') => String(p).replace(/\D/g, '');
const waLink = (p) => { const d = digits(p); return d ? `https://wa.me/${d.length === 10 ? `91${d}` : d}` : null; };

function QuickButton({ icon, label, href, onClick, active, external }) {
  const cls = `flex flex-1 flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition ${active ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'}`;
  if (href) return <a href={href} className={cls} {...(external && { target: '_blank', rel: 'noreferrer' })}><Icon name={icon} />{label}</a>;
  return <button type="button" onClick={onClick} className={cls} disabled={!onClick}><Icon name={icon} />{label}</button>;
}

// Click-to-edit field: shows the value, turns into an input on click, saves on Enter or blur.
function InlineEdit({ label, value, onSave, type = 'text' }) {
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(value || '');
  const [busy, setBusy] = useState(false);
  async function save() {
    if ((v || '') === (value || '')) { setEditing(false); return; }
    setBusy(true);
    try { await onSave(v); setEditing(false); } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  }
  return (
    <div className="group">
      <div className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">{label}</div>
      {editing ? (
        <input autoFocus type={type} className="input mt-0.5 py-1.5" value={v} disabled={busy} onChange={(e) => setV(e.target.value)} onBlur={save}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setV(value || ''); setEditing(false); } }} />
      ) : (
        <button type="button" onClick={() => { setV(value || ''); setEditing(true); }} title="Click to edit"
          className="-mx-1 mt-0.5 flex w-full items-center justify-between rounded px-1 py-1 text-left text-sm text-neutral-950 hover:bg-slate-100">
          <span className={value ? '' : 'text-slate-400'}>{value || 'Add'}</span><span className="text-xs text-slate-300 group-hover:text-brand-600">✎</span>
        </button>
      )}
    </div>
  );
}

/* ---------------- Student ---------------- */
export function StudentPanel({ id, onClose, onChanged }) {
  const { user } = useAuth();
  const { data: s, reload } = useApi(id ? `/students/${id}` : null);
  const { data: feed, reload: reloadFeed } = useApi(id ? `/students/${id}/activity` : null);
  const [tool, setTool] = useState('');
  const canPay = hasRole(user, 'ADMIN', 'ACCOUNTS');
  const refresh = () => { reload(); reloadFeed(); onChanged?.(); };
  const save = (field) => async (value) => { await api(`/students/${id}`, { method: 'PATCH', body: { [field]: value } }); toast('Saved'); refresh(); };
  const active = (s?.enrollments || []).filter((e) => e.status === 'ACTIVE');

  return (
    <SlideOver open={Boolean(id)} onClose={onClose} title={s?.name || 'Loading…'}
      subtitle={s && <>{s.enrollmentNo && <span className="font-mono font-semibold text-brand-700">{s.enrollmentNo}</span>} {s.email}</>}
      footer={<Link href={`/portal/students/${id}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">Open full page <Icon name="external" size={14} /></Link>}>
      {!s ? <div className="space-y-3"><div className="skeleton h-16" /><div className="skeleton h-32" /><div className="skeleton h-24" /></div> : (
        <div className="space-y-6">
          <div className="flex gap-2">
            <QuickButton icon="phone" label="Call" href={s.phone ? `tel:${s.phone}` : undefined} />
            <QuickButton icon="whatsapp" label="WhatsApp" href={waLink(s.studentProfile?.whatsappNumber || s.phone)} external />
            {canPay && <QuickButton icon="payments" label="Record payment" active={tool === 'pay'} onClick={active.length ? () => setTool(tool === 'pay' ? '' : 'pay') : undefined} />}
            <QuickButton icon="batches" label="Add to batch" active={tool === 'batch'} onClick={active.length ? () => setTool(tool === 'batch' ? '' : 'batch') : undefined} />
          </div>
          {tool === 'pay' && <PayForm enrollments={active} onDone={() => { setTool(''); refresh(); }} />}
          {tool === 'batch' && <BatchForm enrollments={active} onDone={() => { setTool(''); refresh(); }} />}

          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="Net fee" value={inr(s.fees.net)} />
            <Mini label="Paid" value={inr(s.fees.paid)} tone="text-emerald-600" />
            <Mini label={s.fees.overdue > 0 ? 'Overdue' : 'Balance'} value={inr(s.fees.overdue > 0 ? s.fees.overdue : s.fees.balance)} tone={s.fees.overdue > 0 ? 'text-red-600' : s.fees.balance ? 'text-amber-600' : 'text-emerald-600'} />
          </div>

          <div className="space-y-2">
            {s.enrollments.map((e) => (
              <div key={e.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div><div className="font-medium text-neutral-950">{e.course.title}</div><div className="text-xs text-slate-500">{e.batches.map((b) => b.name).join(', ') || 'No batch yet'}</div></div>
                  <StatusBadge status={e.status} />
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${e.fees.net ? Math.min(100, (e.fees.paid / e.fees.net) * 100) : 0}%` }} /></div>
                <div className="mt-1 flex justify-between text-xs text-slate-500"><span>{inr(e.fees.paid)} of {inr(e.fees.net)}</span><span>{e.fees.balance ? `${inr(e.fees.balance)} left` : 'Fully paid'}</span></div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <InlineEdit label="Name" value={s.name} onSave={save('name')} />
            <InlineEdit label="Phone" value={s.phone} onSave={save('phone')} />
            <InlineEdit label="WhatsApp" value={s.studentProfile?.whatsappNumber} onSave={save('whatsappNumber')} />
            <InlineEdit label="City" value={s.studentProfile?.city} onSave={save('city')} />
            <InlineEdit label="Parent" value={s.studentProfile?.parentName} onSave={save('parentName')} />
            <InlineEdit label="Parent phone" value={s.studentProfile?.parentPhone} onSave={save('parentPhone')} />
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">Activity</h3>
            <Timeline rows={(feed || []).map((a) => ({ ...a, icon: { paid: 'payments', pending: 'payments', enroll: 'students', batch: 'batches' }[a.kind], dot: { paid: 'bg-emerald-600', pending: 'bg-amber-500', enroll: 'bg-brand-500', batch: 'bg-neutral-950' }[a.kind] }))} empty="No activity yet." />
          </div>
        </div>
      )}
    </SlideOver>
  );
}

function Mini({ label, value, tone = 'text-neutral-950' }) {
  return <div className="rounded-lg bg-slate-50 px-2 py-2"><div className="text-[11px] text-slate-500">{label}</div><div className={`text-sm font-bold ${tone}`}>{value}</div></div>;
}

function PayForm({ enrollments, onDone }) {
  const first = enrollments.find((e) => e.fees.balance > 0) || enrollments[0];
  const [f, setF] = useState({ enrollmentId: first.id, amount: first.fees.balance || '', mode: 'UPI', reference: '', status: 'PAID' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api('/payments', { method: 'POST', body: { ...f, enrollmentId: Number(f.enrollmentId), amount: Number(f.amount) } });
      toast(r.receipt ? `Payment saved. Receipt ${r.receipt.receiptNumber} sent to the student.` : 'Payment saved as pending.');
      onDone();
    } catch (e2) { toast(e2.message, 'error'); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="anim-pop grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4">
      <Field label="Course" className="col-span-2"><select className="input" value={f.enrollmentId} onChange={(e) => { const en = enrollments.find((x) => x.id === Number(e.target.value)); setF({ ...f, enrollmentId: e.target.value, amount: en?.fees.balance || '' }); }}>
        {enrollments.map((e) => <option key={e.id} value={e.id}>{e.course.title} ({inr(e.fees.balance)} left)</option>)}</select></Field>
      <Field label="Amount (₹)"><input className="input" type="number" min="1" required value={f.amount} onChange={set('amount')} /></Field>
      <Field label="Mode"><select className="input" value={f.mode} onChange={set('mode')}>{['UPI', 'CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'ONLINE'].map((m) => <option key={m} value={m}>{titleCase(m)}</option>)}</select></Field>
      <Field label="Reference"><input className="input" value={f.reference} onChange={set('reference')} placeholder={f.mode === 'CASH' ? 'Optional' : 'UTR / cheque no.'} /></Field>
      <Field label="Status"><select className="input" value={f.status} onChange={set('status')}><option value="PAID">Paid (send receipt)</option><option value="PENDING">Pending check</option></select></Field>
      <div className="col-span-2 flex justify-end"><button className="btn-primary" disabled={busy} data-loading={busy || undefined}>{busy ? 'Saving…' : 'Save payment'}</button></div>
    </form>
  );
}

function BatchForm({ enrollments, onDone }) {
  const { data: batches } = useApi('/batches?active=1');
  const [eid, setEid] = useState(enrollments[0].id);
  const [batchId, setBatchId] = useState('');
  const [busy, setBusy] = useState(false);
  const en = enrollments.find((e) => e.id === Number(eid));
  const choices = (batches || []).filter((b) => !b.course || b.course.id === en?.courseId || b.courseId === en?.courseId).filter((b) => !en?.batches.some((x) => x.id === b.id));
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try { await api(`/enrollments/${eid}/batches`, { method: 'POST', body: { batchId: Number(batchId) } }); toast('Added to the batch. The student has been told.'); onDone(); } catch (e2) { toast(e2.message, 'error'); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="anim-pop grid gap-3 rounded-lg bg-slate-50 p-4">
      {enrollments.length > 1 && <Field label="Course"><select className="input" value={eid} onChange={(e) => { setEid(e.target.value); setBatchId(''); }}>{enrollments.map((e) => <option key={e.id} value={e.id}>{e.course.title}</option>)}</select></Field>}
      <Field label="Batch"><select className="input" required value={batchId} onChange={(e) => setBatchId(e.target.value)}>
        <option value="">{choices.length ? 'Choose an active batch' : 'No other active batch for this course'}</option>
        {choices.map((b) => <option key={b.id} value={b.id}>{b.name}{b.timing ? ` · ${b.timing}` : ''}</option>)}</select></Field>
      <div className="flex justify-end"><button className="btn-primary" disabled={busy || !batchId}>{busy ? 'Adding…' : 'Add to batch'}</button></div>
    </form>
  );
}

/* ---------------- Lead ---------------- */
const STAGES = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'NOT_INTERESTED', 'READY_FOR_COUNSELLING', 'COUNSELLING', 'ENROLLED', 'LOST'];

export function LeadPanel({ id, onClose, onChanged }) {
  const { data: l, reload } = useApi(id ? `/leads/${id}` : null);
  const [tool, setTool] = useState('');
  const refresh = () => { reload(); onChanged?.(); };
  const save = (field) => async (value) => { await api(`/leads/${id}`, { method: 'PATCH', body: { [field]: value } }); toast('Saved'); refresh(); };
  async function stage(status) {
    try { await api(`/leads/${id}`, { method: 'PATCH', body: { status } }); toast(`Moved to ${titleCase(status)}`); refresh(); } catch (e) { toast(e.message, 'error'); }
  }
  const history = l ? [
    ...l.activities.map((a) => ({ key: `a${a.id}`, at: a.createdAt, by: a.user?.name || 'System', text: `${a.action}${a.fromStatus && a.toStatus ? `: ${titleCase(a.fromStatus)} → ${titleCase(a.toStatus)}` : ''}${a.note ? ` “${a.note}”` : ''}` })),
    ...l.followUps.map((f) => ({ key: `f${f.id}`, at: f.createdAt, by: f.user?.name, icon: 'phone', dot: 'bg-amber-500', text: `Follow-up: ${f.note}${f.scheduledAt ? ` (next ${fmtDateTime(f.scheduledAt)})` : ''}` })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)) : [];

  return (
    <SlideOver open={Boolean(id)} onClose={onClose} title={l?.name || 'Loading…'}
      subtitle={l && <span className="inline-flex items-center gap-2"><StatusBadge status={l.status} />{titleCase(l.source)} · added {fmtDateTime(l.createdAt)}</span>}
      footer={<Link href={`/portal/leads/${id}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">Open full page (enroll, reassign) <Icon name="external" size={14} /></Link>}>
      {!l ? <div className="space-y-3"><div className="skeleton h-16" /><div className="skeleton h-32" /></div> : (
        <div className="space-y-6">
          <div className="flex gap-2">
            <QuickButton icon="phone" label="Call" href={l.phone ? `tel:${l.phone}` : undefined} />
            <QuickButton icon="whatsapp" label="WhatsApp" href={waLink(l.phone)} external />
            <QuickButton icon="bell" label="Follow-up" active={tool === 'fu'} onClick={() => setTool(tool === 'fu' ? '' : 'fu')} />
            <QuickButton icon="messages" label="Note" active={tool === 'note'} onClick={() => setTool(tool === 'note' ? '' : 'note')} />
          </div>
          {tool === 'fu' && <FollowUpForm id={id} onDone={() => { setTool(''); refresh(); }} />}
          {tool === 'note' && <NoteForm id={id} onDone={() => { setTool(''); refresh(); }} />}

          <div>
            <div className="mb-2 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Stage</div>
            <div className="flex flex-wrap gap-1.5">
              {STAGES.map((st) => (
                <button key={st} type="button" disabled={l.status === st || (l.status === 'ENROLLED' && l.enrolledStudentId)} onClick={() => stage(st)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${l.status === st ? 'bg-neutral-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-100 hover:text-brand-800 disabled:opacity-50'}`}>{titleCase(st)}</button>
              ))}
            </div>
            {l.nextFollowUpAt && <p className={`mt-2 text-xs ${new Date(l.nextFollowUpAt) < new Date() ? 'font-semibold text-red-600' : 'text-slate-500'}`}>Next follow-up {fmtDateTime(l.nextFollowUpAt)}</p>}
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <InlineEdit label="Name" value={l.name} onSave={save('name')} />
            <InlineEdit label="Phone" value={l.phone} onSave={save('phone')} />
            <InlineEdit label="Email" value={l.email} onSave={save('email')} type="email" />
            <InlineEdit label="City" value={l.city} onSave={save('city')} />
            <InlineEdit label="Course interest" value={l.courseInterest} onSave={save('courseInterest')} />
            <InlineEdit label="Company / college" value={l.organization} onSave={save('organization')} />
          </div>
          <div className="text-xs text-slate-500">Tele caller: <b className="text-slate-700">{l.telecaller?.name || 'Unassigned'}</b>{l.counsellor && <> · Counsellor: <b className="text-slate-700">{l.counsellor.name}</b></>}</div>
          {l.message && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">“{l.message}”</p>}

          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">History</h3>
            <Timeline rows={history} empty="No history yet." />
          </div>
        </div>
      )}
    </SlideOver>
  );
}

function FollowUpForm({ id, onDone }) {
  const [f, setF] = useState(() => {
    const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(11, 0, 0, 0);
    return { note: '', scheduledAt: new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) };
  });
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try { await api(`/leads/${id}/followups`, { method: 'POST', body: { note: f.note, scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString() : null } }); toast('Follow-up saved'); onDone(); } catch (e2) { toast(e2.message, 'error'); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="anim-pop grid gap-3 rounded-lg bg-slate-50 p-4">
      <Field label="What happened on the call?"><textarea className="input" rows={2} required value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <Field label="Next call"><input className="input" type="datetime-local" value={f.scheduledAt} onChange={(e) => setF({ ...f, scheduledAt: e.target.value })} /></Field>
      <div className="flex justify-end"><button className="btn-primary" disabled={busy} data-loading={busy || undefined}>{busy ? 'Saving…' : 'Save follow-up'}</button></div>
    </form>
  );
}

function NoteForm({ id, onDone }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try { await api(`/leads/${id}`, { method: 'PATCH', body: { note } }); toast('Note added'); onDone(); } catch (e2) { toast(e2.message, 'error'); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="anim-pop flex gap-2 rounded-lg bg-slate-50 p-4">
      <input className="input" autoFocus required placeholder="Add a note to this lead" value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn-primary" disabled={busy} data-loading={busy || undefined}>Add</button>
    </form>
  );
}
