'use client';
import { Icon } from '@/components/portal/icons';
import PhoneInput from '@/components/PhoneInput';
// Turns a lead into a student: creates the login, the enrollment with fee, and (optionally) the batch place.
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi, Alert, Modal, Field } from '@/components/portal/ui';
import FeePlanFields, { defaultPlan, planBody } from '@/components/portal/FeePlan';

export default function EnrollModal({ lead, onClose, onDone }) {
  const { data: courses } = useApi('/courses');
  const { data: batches } = useApi('/batches?active=1');
  const [f, setF] = useState({ name: lead.name, email: lead.email || '', phone: lead.phone || '', whatsappOptIn: true });
  const blank = { courseId: '', batchId: '', totalFee: '', discount: '0', plan: defaultPlan() };
  const [rows, setRows] = useState([blank]);
  const setRow = (k, key) => (e) => setRows(rows.map((r, i) => {
    if (i !== k) return r;
    const next = { ...r, [key]: e.target.value };
    if (key === 'courseId') {
      const c = courses?.find((x) => String(x.id) === e.target.value);
      next.totalFee = c?.fee ? String(Number(c.fee)) : '';
      next.batchId = '';
    }
    return next;
  }));
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF({ ...f, [k]: v });
  };
  async function submit(e) {
    e.preventDefault();
    try {
      setErr('');
      const r = await api(`/leads/${lead.id}/enroll`, {
        method: 'POST',
        body: { ...f, courses: rows.map((r) => ({ courseId: Number(r.courseId), batchId: r.batchId ? Number(r.batchId) : null, totalFee: Number(r.totalFee), discount: Number(r.discount || 0), ...planBody(r.plan) })) },
      });
      setResult(r);
    } catch (e2) { setErr(e2.message); }
  }
  async function markOnly() {
    try {
      setErr('');
      await api(`/leads/${lead.id}`, { method: 'PATCH', body: { status: 'ENROLLED', note: 'Marked enrolled without creating a student account' } });
      onDone('Lead marked as enrolled.');
    } catch (e2) { setErr(e2.message); }
  }
  if (result) {
    return (
      <Modal open onClose={() => onDone('Student enrolled.')} title="Student enrolled">
        <p className="text-sm text-slate-700">{result.student.name} is enrolled in {(result.enrollments || [result.enrollment]).map((e) => e.course.title).join(', ')}.</p>
        {result.tempPassword ? (
          <div className="mt-4 rounded-lg bg-brand-50 p-4 text-sm">
            <p className="font-semibold text-neutral-950">Student login</p>
            <p>Email: {result.student.email}</p>
            <p>Temporary password: <code className="font-mono">{result.tempPassword}</code></p>
            <p className="mt-2 text-xs text-slate-500">These details were also sent to the student by email/WhatsApp. They should change the password after signing in.</p>
          </div>
        ) : <p className="mt-3 text-sm text-slate-500">The student already had an account, so they can log in with their existing password.</p>}
        <button className="btn-primary mt-5 w-full" onClick={() => onDone('Student enrolled.')}>Done</button>
      </Modal>
    );
  }
  const total = rows.reduce((t, r) => t + Math.max(0, Number(r.totalFee || 0) - Number(r.discount || 0)), 0);
  return (
    <Modal open onClose={onClose} title="Enroll as student" wide>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        <Field label="Student name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
        <Field label="Email (login)"><input className="input" type="email" required value={f.email} onChange={set('email')} /></Field>
        <Field label="Mobile / WhatsApp"><PhoneInput required value={f.phone} onChange={set('phone')} /></Field>
        <div className="space-y-2 sm:col-span-3">
          <p className="text-sm font-semibold text-neutral-950">Courses</p>
          {rows.map((r, k) => {
            const taken = rows.filter((_, i) => i !== k).map((x) => x.courseId);
            const courseBatches = (batches || []).filter((b) => !r.courseId || !b.course || String(b.course.id) === r.courseId);
            return (
              <div key={k} className="grid items-end gap-2 rounded-md bg-slate-50 p-3 sm:grid-cols-[1.4fr_1.2fr_0.8fr_0.7fr_auto]">
                <Field label={`Course ${rows.length > 1 ? k + 1 : ''}`}>
                  <select className="input" required value={r.courseId} onChange={setRow(k, 'courseId')}>
                    <option value="">Select course</option>
                    {courses?.map((c) => <option key={c.id} value={c.id} disabled={taken.includes(String(c.id))}>{c.title}</option>)}
                  </select>
                </Field>
                <Field label="Batch (optional)">
                  <select className="input" value={r.batchId} onChange={setRow(k, 'batchId')}>
                    <option value="">Assign later</option>
                    {courseBatches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </Field>
                <Field label="Fee (₹)"><input className="input" type="number" min="0" required value={r.totalFee} onChange={setRow(k, 'totalFee')} /></Field>
                <Field label="Discount (₹)"><input className="input" type="number" min="0" value={r.discount} onChange={setRow(k, 'discount')} /></Field>
                <button type="button" className="btn-ghost btn-sm mb-1 text-red-600 disabled:invisible" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, i) => i !== k))} aria-label="Remove course"><Icon name="close" size={16} /></button>
                <div className="sm:col-span-5">
                  <FeePlanFields value={r.plan} net={Number(r.totalFee || 0) - Number(r.discount || 0)} onChange={(plan) => setRows(rows.map((x, i) => (i === k ? { ...x, plan } : x)))} />
                </div>
              </div>
            );
          })}
          <div className="flex items-center justify-between text-sm">
            <button type="button" className="btn-ghost btn-sm" onClick={() => setRows([...rows, { ...blank, plan: defaultPlan() }])}>+ Add another course</button>
            {rows.length > 1 && <span className="text-slate-600">Total fee: <b>₹{total.toLocaleString('en-IN')}</b> across {rows.length} courses</span>}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-3">
          <input type="checkbox" checked={f.whatsappOptIn} onChange={set('whatsappOptIn')} /> Student agrees to receive receipts and updates on WhatsApp
        </label>
        <div className="sm:col-span-3"><Alert>{err}</Alert></div>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
          <button type="button" className="btn-ghost btn-sm text-slate-500" onClick={markOnly} title="Moves the lead to Enrolled. No student login, fee or batch is created.">
            Only mark as enrolled
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn-primary">Enroll student</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
