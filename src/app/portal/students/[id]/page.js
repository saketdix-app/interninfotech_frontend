'use client';
import { Icon } from '@/components/portal/icons';
import { Timeline } from '@/components/portal/Insights';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { api, inr, fmtDate, openFile, titleCase } from '@/lib/api';
import { useAuth, hasRole } from '@/lib/auth';
import FeePlanFields, { defaultPlan, planBody, planSummary } from '@/components/portal/FeePlan';
import { useApi, Loading, Alert, Modal, Field, StatusBadge, Stat, withUser } from '@/components/portal/ui';

const MODES = ['UPI', 'CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'ONLINE'];

function StudentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: s, error, loading, reload: reloadStudent } = useApi(`/students/${id}`);
  const { data: feed, reload: reloadFeed } = useApi(`/students/${id}/activity`);
  const reload = () => { reloadStudent(); reloadFeed(); };
  const [payFor, setPayFor] = useState(null);
  const [editPay, setEditPay] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [scheduling, setScheduling] = useState(null);
  const [msg, setMsg] = useState({ error: '', ok: '' });
  if (loading && !s) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!s) return null;
  const isAccounts = hasRole(user, 'ADMIN', 'ACCOUNTS');
  const canEnroll = hasRole(user, 'ADMIN', 'ACCOUNTS', 'COUNSELLOR');
  const multi = s.enrollments.length > 1;
  const removeBatch = async (e, b) => {
    if (!confirm(`Take ${s.name} out of ${b.name}?`)) return;
    try { await api(`/enrollments/${e.id}/batches/${b.id}`, { method: 'DELETE' }); setMsg({ error: '', ok: `Removed from ${b.name}.` }); reload(); } catch (e2) { setMsg({ error: e2.message, ok: '' }); }
  };
  const p = s.studentProfile || {};

  const remind = async (iid) => {
    try {
      const r = await api(`/installments/${iid}/remind`, { method: 'POST' });
      const via = [r.whatsapp === 'sent' && 'WhatsApp', r.email === 'sent' && 'email'].filter(Boolean);
      setMsg({ error: '', ok: `Reminder sent in the portal${via.length ? ` and by ${via.join(' and ')}` : ''}.` });
      reload();
    } catch (e) { setMsg({ error: e.message, ok: '' }); }
  };
  const removeDue = async (iid) => {
    if (!confirm('Remove this due date?')) return;
    try { await api(`/installments/${iid}`, { method: 'DELETE' }); reload(); } catch (e) { setMsg({ error: e.message, ok: '' }); }
  };

  const resend = async (rid) => {
    try {
      const r = await api(`/receipts/${rid}/resend-whatsapp`, { method: 'POST' });
      setMsg({ error: '', ok: r.testMode ? 'WhatsApp is in test mode: the message was logged, not sent.' : 'Receipt sent on WhatsApp.' });
      reload();
    } catch (e) { setMsg({ error: e.message, ok: '' }); }
  };

  return (
    <>
      <Link href="/portal/students" className="text-sm text-brand-700">← Students</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-950">{s.name}</h1>
          <p className="text-sm text-slate-500"><span className="font-mono font-semibold text-brand-700">{s.enrollmentNo || '-'}</span> · {s.email} · {s.phone}</p>
        </div>
        {canEnroll && <button className="btn-outline" onClick={() => setEnrolling(true)}>+ Enroll in another course</button>}
      </div>
      <div className="mb-4 space-y-2"><Alert>{msg.error}</Alert><Alert tone="success">{msg.ok}</Alert></div>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Stat label="Net fee" value={inr(s.fees.net)} tone="navy" hint={multi ? `Total of ${s.enrollments.length} courses` : undefined} />
        <Stat label="Paid" value={inr(s.fees.paid)} tone="green" hint={multi ? 'All courses' : undefined} />
        <Stat label="Awaiting verification" value={inr(s.fees.pendingVerification)} tone="amber" />
        <Stat label="Balance" value={inr(s.fees.balance)} tone={s.fees.balance > 0 ? 'red' : 'green'} hint={multi ? 'All courses' : undefined} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {s.enrollments.map((e) => (
            <section key={e.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4">
                <div>
                  <h2 className="font-semibold text-neutral-950">{e.course.title} <StatusBadge status={e.status} /></h2>
                  <p className="text-xs text-slate-500">Fee {inr(e.totalFee)}{Number(e.discount) > 0 && ` − discount ${inr(e.discount)}`} · Enrolled {fmtDate(e.createdAt)}{planSummary(e) && <> · <span className="font-medium text-neutral-950">{planSummary(e)}</span></>}</p>
                  <p className="mt-1 text-xs"><span className="text-emerald-700">Paid {inr(e.fees.paid)}</span>{e.fees.pendingVerification > 0 && <span className="text-amber-700"> · {inr(e.fees.pendingVerification)} awaiting verification</span>} · <span className={e.fees.balance > 0 ? 'font-semibold text-red-600' : 'text-emerald-700'}>{e.fees.balance > 0 ? `Balance ${inr(e.fees.balance)}` : 'Fully paid'}</span></p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-500">Batches:</span>
                    {e.batches.map((b) => (
                      <span key={b.id} className={`badge ${b.isActive ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>
                        {b.name}{!b.isActive && ' (off)'}
                        {canEnroll && <button className="ml-1 text-slate-400 hover:text-red-600" onClick={() => removeBatch(e, b)} aria-label={`Remove from ${b.name}`}><Icon name="close" size={16} /></button>}
                      </span>
                    ))}
                    {!e.batches.length && <span className="text-slate-400">none yet</span>}
                    {canEnroll && <AddBatch enrollment={e} onDone={(m, bad) => { setMsg(bad ? { error: m, ok: '' } : { error: '', ok: m }); reload(); }} />}
                  </div>
                </div>
                {isAccounts && <button className="btn-primary btn-sm" onClick={() => setPayFor(e)}>+ Record payment</button>}
              </div>
              <div className="border-b border-slate-100 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-neutral-950">Fee due dates</h3>
                  {isAccounts && <button className="btn-ghost btn-sm" onClick={() => setScheduling(e)}>+ Add due dates</button>}
                </div>
                {e.installments.length ? (
                  <ul className="space-y-1 text-sm">
                    {e.installments.map((i) => (
                      <li key={i.id} className="flex flex-wrap items-center gap-3 rounded-md bg-slate-50 px-3 py-2">
                        <span className="w-28 font-medium">{fmtDate(i.dueDate)}</span>
                        <span className="w-24">{inr(i.amount)}</span>
                        <span className={`badge ${{ PAID: 'bg-emerald-100 text-emerald-700', OVERDUE: 'bg-red-100 text-red-700', PART_PAID: 'bg-amber-100 text-amber-700', DUE: 'bg-sky-100 text-sky-700' }[i.status]}`}>{titleCase(i.status)}{i.status === 'PART_PAID' ? ` · ${inr(i.outstanding)} left` : ''}</span>
                        {i.note && <span className="text-xs text-slate-500">{i.note}</span>}
                        <span className="ml-auto text-xs text-slate-400">{i.lastReminderAt ? `Reminded ${fmtDate(i.lastReminderAt)} (${i.reminderCount}×)` : i.outstanding > 0 ? (i.status === 'OVERDUE' ? 'Weekly reminder until paid' : 'Auto reminder when payment window opens') : ''}</span>
                        {isAccounts && i.outstanding > 0 && <button className="btn-ghost btn-sm" onClick={() => remind(i.id)}>Remind now</button>}
                        {isAccounts && <button className="btn-ghost btn-sm text-red-600" onClick={() => removeDue(i.id)} aria-label="Remove due date"><Icon name="close" size={16} /></button>}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-xs text-slate-400">No due dates set. Add them so the student gets automatic fee reminders.</p>}
              </div>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Date</th><th>Amount</th><th>Mode / reference</th><th>Status</th><th>Receipt</th><th></th></tr></thead>
                  <tbody>
                    {e.payments.map((pm) => (
                      <tr key={pm.id}>
                        <td className="text-xs">{fmtDate(pm.paidAt || pm.createdAt)}</td>
                        <td className="font-semibold">{inr(pm.amount)}</td>
                        <td className="text-xs">{titleCase(pm.mode)}<br /><span className="text-slate-500">{pm.reference || '-'}</span></td>
                        <td><StatusBadge status={pm.status} /></td>
                        <td className="text-xs">
                          {pm.receipt ? (
                            <>
                              <button className="text-brand-700 hover:underline" onClick={() => openFile(`/receipts/${pm.receipt.id}/pdf`)}>{pm.receipt.receiptNumber}</button>
                              <div className="text-slate-400">{pm.receipt.whatsappSentAt ? 'WhatsApp ✓' : 'WhatsApp –'} · {pm.receipt.emailSentAt ? 'Email ✓' : 'Email –'}</div>
                            </>
                          ) : '-'}
                        </td>
                        <td className="text-right whitespace-nowrap">
                          {isAccounts && <button className="btn-ghost btn-sm" onClick={() => setEditPay(pm)}>Update</button>}
                          {isAccounts && pm.receipt && <button className="btn-ghost btn-sm" onClick={() => resend(pm.receipt.id)}>Resend</button>}
                        </td>
                      </tr>
                    ))}
                    {!e.payments.length && <tr><td colSpan={6} className="text-center text-sm text-slate-400">No payments yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          {!s.enrollments.length && <Alert tone="warn">No enrollments yet. Add one to start recording fees.</Alert>}
        </div>
        <div className="space-y-6">
        <aside className="card h-fit p-5 text-sm">
          <h2 className="font-semibold text-neutral-950">Contact details</h2>
          <dl className="mt-3 space-y-2">
            <div><dt className="text-xs text-slate-500">WhatsApp</dt><dd>{p.whatsappNumber || '-'} {p.whatsappOptIn ? <span className="badge bg-emerald-100 text-emerald-700">Notifications on</span> : <span className="badge bg-slate-100 text-slate-500">Off</span>}</dd></div>
            <div><dt className="text-xs text-slate-500">Email notifications</dt><dd>{p.emailNotifications === false ? 'Off' : 'On'}</dd></div>
            <div><dt className="text-xs text-slate-500">Parent / guardian</dt><dd>{p.parentName || '-'}</dd></div>
            <div><dt className="text-xs text-slate-500">Parent phone</dt><dd>{[p.parentPhone, p.parentAltPhone].filter(Boolean).join(', ') || '-'}</dd></div>
            <div><dt className="text-xs text-slate-500">Parent email</dt><dd>{p.parentEmail || '-'}</dd></div>
            <div><dt className="text-xs text-slate-500">Address</dt><dd>{[p.address, p.city].filter(Boolean).join(', ') || '-'}</dd></div>
            <div><dt className="text-xs text-slate-500">Batches</dt><dd>{s.batchMemberships.map((b) => b.batch.name).join(', ') || '-'}</dd></div>
          </dl>
        </aside>
        <section className="card p-5">
          <h2 className="mb-4 font-semibold text-neutral-950">Activity</h2>
          <Timeline rows={(feed || []).map((a) => ({ ...a, icon: { paid: 'payments', pending: 'payments', enroll: 'students', batch: 'batches' }[a.kind], dot: { paid: 'bg-emerald-600', pending: 'bg-amber-500', enroll: 'bg-brand-500', batch: 'bg-neutral-950' }[a.kind] }))} empty="No activity yet." />
        </section>
        </div>
      </div>

      {payFor && <PaymentForm enrollment={payFor} onClose={() => setPayFor(null)} onSaved={(m) => { setPayFor(null); setMsg({ error: '', ok: m }); reload(); }} />}
      {editPay && <PaymentForm payment={editPay} onClose={() => setEditPay(null)} onSaved={(m) => { setEditPay(null); setMsg({ error: '', ok: m }); reload(); }} />}
      {scheduling && <ScheduleForm enrollment={scheduling} onClose={() => setScheduling(null)} onSaved={() => { setScheduling(null); setMsg({ error: '', ok: 'Due dates saved. The student will be reminded automatically.' }); reload(); }} />}
      {enrolling && <EnrollmentForm studentId={s.id} enrolled={s.enrollments.filter((e) => e.status === 'ACTIVE').map((e) => e.courseId)} onClose={() => setEnrolling(false)} onSaved={(m) => { setEnrolling(false); setMsg({ error: '', ok: m }); reload(); }} />}
    </>
  );
}

function PaymentForm({ enrollment, payment, onClose, onSaved }) {
  const editing = !!payment;
  const [f, setF] = useState({
    amount: payment ? String(Number(payment.amount)) : '', mode: payment?.mode || 'UPI', reference: payment?.reference || '',
    status: payment?.status || 'PAID', paidAt: (payment?.paidAt || new Date().toISOString()).slice(0, 10), remarks: payment?.remarks || '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const locked = editing && !!payment.receipt;

  async function save(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const body = { ...f, amount: Number(f.amount), reference: f.reference || null, remarks: f.remarks || null, paidAt: f.paidAt ? new Date(f.paidAt).toISOString() : null };
    try {
      const r = editing
        ? await api(`/payments/${payment.id}`, { method: 'PATCH', body: locked ? { reference: body.reference, remarks: body.remarks, status: body.status } : body })
        : await api('/payments', { method: 'POST', body: { ...body, enrollmentId: enrollment.id } });
      onSaved(r.receipt && !payment?.receipt ? `Payment saved. Receipt ${r.receipt.receiptNumber} was generated and sent to the student.` : 'Payment saved.');
    } catch (e2) { setErr(e2.message); setBusy(false); }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Update payment' : 'Record payment'}>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (₹)"><input className="input" type="number" min="1" step="0.01" required disabled={locked} value={f.amount} onChange={set('amount')} /></Field>
        <Field label="Mode">
          <select className="input" value={f.mode} disabled={locked} onChange={set('mode')}>{MODES.map((m) => <option key={m} value={m}>{titleCase(m)}</option>)}</select>
        </Field>
        <Field label="Reference (UTR / txn / cheque no.)" className="sm:col-span-2">
          <input className="input" value={f.reference} onChange={set('reference')} required={f.mode !== 'CASH' && f.status === 'PAID'} />
        </Field>
        <Field label="Status">
          <select className="input" value={f.status} onChange={set('status')}>
            <option value="PENDING">Pending (awaiting verification)</option>
            <option value="PAID">Paid (send receipt)</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        </Field>
        <Field label="Payment date"><input className="input" type="date" value={f.paidAt} disabled={locked} onChange={set('paidAt')} /></Field>
        <Field label="Remarks" className="sm:col-span-2"><input className="input" value={f.remarks} onChange={set('remarks')} /></Field>
        {f.status === 'PAID' && !payment?.receipt && (
          <p className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-neutral-950 sm:col-span-2">Saving as Paid creates a PDF receipt in the student portal, emails it, and sends it on WhatsApp if the student opted in.</p>
        )}
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy} data-loading={busy || undefined}>{busy ? 'Saving...' : 'Save payment'}</button>
        </div>
      </form>
    </Modal>
  );
}

// Split the balance into installments, or add a single due date.
function ScheduleForm({ enrollment, onClose, onSaved }) {
  const net = Number(enrollment.totalFee) - Number(enrollment.discount);
  const scheduled = enrollment.installments.reduce((s, i) => s + Number(i.amount), 0);
  const left = Math.max(0, net - scheduled);
  const nextMonth = new Date(); nextMonth.setDate(10); nextMonth.setMonth(nextMonth.getMonth() + 1);
  const [count, setCount] = useState(left > 0 ? 3 : 1);
  const [first, setFirst] = useState(nextMonth.toISOString().slice(0, 10));
  const [gap, setGap] = useState(1);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const plan = rows || Array.from({ length: Math.max(1, Number(count) || 1) }, (_, k) => {
    const d = new Date(first); d.setMonth(d.getMonth() + k * Number(gap || 1));
    const each = Math.floor((left || 0) / Math.max(1, count));
    const amount = k === count - 1 ? (left || 0) - each * (count - 1) : each;
    return { amount: String(amount || ''), dueDate: d.toISOString().slice(0, 10), note: `Installment ${k + 1}` };
  });
  const edit = (k, key, v) => setRows(plan.map((r, i) => (i === k ? { ...r, [key]: v } : r)));
  async function save(e) {
    e.preventDefault();
    try {
      await api(`/enrollments/${enrollment.id}/installments`, { method: 'POST', body: { installments: plan.map((r) => ({ amount: Number(r.amount), dueDate: r.dueDate, note: r.note || null })) } });
      onSaved();
    } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title={`Fee due dates: ${enrollment.course.title}`} wide>
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm text-slate-600">Net fee {inr(net)} · already scheduled {inr(scheduled)} · <span className="font-semibold">left to schedule {inr(left)}</span></p>
        {!rows && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Number of installments"><input className="input" type="number" min="1" max="24" value={count} onChange={(e) => setCount(Math.min(24, Math.max(1, Number(e.target.value) || 1)))} /></Field>
            <Field label="First due date"><input className="input" type="date" value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
            <Field label="Every (months)"><input className="input" type="number" min="1" max="12" value={gap} onChange={(e) => setGap(e.target.value)} /></Field>
          </div>
        )}
        <table className="table">
          <thead><tr><th>Due date</th><th>Amount (₹)</th><th>Note</th></tr></thead>
          <tbody>
            {plan.map((r, k) => (
              <tr key={k}>
                <td><input className="input" type="date" required value={r.dueDate} onChange={(e) => edit(k, 'dueDate', e.target.value)} /></td>
                <td><input className="input" type="number" min="1" step="0.01" required value={r.amount} onChange={(e) => edit(k, 'amount', e.target.value)} /></td>
                <td><input className="input" value={r.note} onChange={(e) => edit(k, 'note', e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-slate-500">Students are reminded in the portal, by email and on WhatsApp (if turned on) a few days before each due date and again while it is unpaid. Payments are counted against the earliest due date first.</p>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          {rows && <button type="button" className="btn-ghost mr-auto" onClick={() => setRows(null)}>Reset</button>}
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save due dates</button>
        </div>
      </form>
    </Modal>
  );
}

// Picks one of the course's active batches and adds the student to it.
function AddBatch({ enrollment, onDone }) {
  const [open, setOpen] = useState(false);
  const { data: batches } = useApi(open ? '/batches?active=1' : null);
  if (!open) return <button className="btn-ghost btn-sm" onClick={() => setOpen(true)}>+ Add batch</button>;
  const have = new Set(enrollment.batches.map((b) => b.id));
  const options = (batches || []).filter((b) => !have.has(b.id) && (!b.course || b.course.id === enrollment.courseId));
  const pick = async (ev) => {
    const batchId = Number(ev.target.value);
    if (!batchId) return;
    try {
      await api(`/enrollments/${enrollment.id}/batches`, { method: 'POST', body: { batchId } });
      onDone(`Added to ${options.find((b) => b.id === batchId)?.name}. The student has been told.`);
    } catch (e2) { onDone(e2.message, true); }
    setOpen(false);
  };
  return (
    <select className="input w-auto py-1 text-xs" autoFocus defaultValue="" onChange={pick} onBlur={() => setOpen(false)}>
      <option value="">{batches ? (options.length ? `Add to a ${enrollment.course.title} batch…` : 'No other active batch for this course') : 'Loading…'}</option>
      {options.map((b) => <option key={b.id} value={b.id}>{b.name}{b.timing ? ` · ${b.timing}` : ''}</option>)}
    </select>
  );
}

function EnrollmentForm({ studentId, enrolled = [], onClose, onSaved }) {
  const { data: courses } = useApi('/courses');
  const { data: batches } = useApi('/batches?active=1');
  const [f, setF] = useState({ courseId: '', batchId: '', totalFee: '', discount: '0' });
  const [plan, setPlan] = useState(defaultPlan);
  const [err, setErr] = useState('');
  const set = (k) => (e) => {
    const next = { ...f, [k]: e.target.value };
    if (k === 'courseId') { const c = courses?.find((x) => String(x.id) === e.target.value); if (c?.fee) next.totalFee = String(Number(c.fee)); next.batchId = ''; }
    setF(next);
  };
  async function save(e) {
    e.preventDefault();
    try {
      const r = await api(`/students/${studentId}/enrollments`, { method: 'POST', body: { courseId: Number(f.courseId), batchId: f.batchId ? Number(f.batchId) : null, totalFee: Number(f.totalFee), discount: Number(f.discount || 0), ...planBody(plan) } });
      onSaved(`Enrolled in ${r.course.title}. Record payments and due dates for it in its own section below.`);
    } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title="Enroll in another course" wide>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Course" className="sm:col-span-2">
          <select className="input" required value={f.courseId} onChange={set('courseId')}>
            <option value="">Select</option>{courses?.map((c) => <option key={c.id} value={c.id} disabled={enrolled.includes(c.id)}>{c.title}{enrolled.includes(c.id) ? ' (already enrolled)' : ''}</option>)}
          </select>
        </Field>
        <Field label="Batch" className="sm:col-span-2">
          <select className="input" value={f.batchId} onChange={set('batchId')}>
            <option value="">Assign later</option>{batches?.filter((b) => !f.courseId || !b.course || String(b.course.id) === f.courseId).map((b) => <option key={b.id} value={b.id}>{b.name}{b.timing ? ` · ${b.timing}` : ''}</option>)}
          </select>
        </Field>
        <Field label="Total fee (₹)"><input className="input" type="number" min="0" required value={f.totalFee} onChange={set('totalFee')} /></Field>
        <Field label="Discount (₹)"><input className="input" type="number" min="0" value={f.discount} onChange={set('discount')} /></Field>
        <div className="sm:col-span-2"><FeePlanFields value={plan} onChange={setPlan} net={Number(f.totalFee || 0) - Number(f.discount || 0)} /></div>
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(StudentDetail);
