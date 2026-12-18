'use client';
// Pipeline board: one column per lead stage. Drag a card to another column to move the lead.
// Dropping on "Enrolled" opens the enroll form (create the student login, fee and batch, or just mark it).
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api, fmtDateTime, titleCase } from '@/lib/api';
import { Alert, Loading, Modal } from '@/components/portal/ui';
import EnrollModal from '@/components/portal/EnrollModal';
import { toast } from '@/lib/toast';

const COLUMNS = [
  { status: 'NEW', label: 'New', bar: 'bg-sky-500' },
  { status: 'CONTACTED', label: 'Contacted', bar: 'bg-indigo-500' },
  { status: 'FOLLOW_UP', label: 'Follow up', bar: 'bg-amber-500' },
  { status: 'READY_FOR_COUNSELLING', label: 'Ready for counselling', bar: 'bg-violet-500' },
  { status: 'COUNSELLING', label: 'Counselling', bar: 'bg-fuchsia-500' },
  { status: 'ENROLLED', label: 'Enrolled', bar: 'bg-emerald-500' },
  { status: 'NOT_INTERESTED', label: 'Not interested', bar: 'bg-slate-400' },
  { status: 'LOST', label: 'Lost', bar: 'bg-red-500' },
];
const NEEDS_REASON = ['NOT_INTERESTED', 'LOST'];

const daysSince = (d) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000));

export default function LeadBoard({ filters }) {
  const [cols, setCols] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [dragging, setDragging] = useState(null); // { lead, from }
  const [over, setOver] = useState(null);
  const [enrolling, setEnrolling] = useState(null);
  const [reasonFor, setReasonFor] = useState(null); // { lead, to }
  const [tick, setTick] = useState(0);

  const qs = useMemo(() => new URLSearchParams(Object.entries(filters).filter(([k, v]) => v && ['q', 'source', 'enquiryType'].includes(k))).toString(), [filters]);

  useEffect(() => {
    let live = true;
    api(`/leads/board?${qs}`)
      .then((r) => { if (live) { setCols(Object.fromEntries(r.columns.map((c) => [c.status, c]))); setError(''); } })
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [qs, tick]);
  const reload = () => setTick((t) => t + 1);

  // Move the card on screen straight away, then save. Put it back if the save fails.
  async function move(lead, to, note) {
    const from = lead.status;
    if (from === to) return;
    setOk(''); setError('');
    setCols((c) => ({
      ...c,
      [from]: { ...c[from], total: c[from].total - 1, items: c[from].items.filter((l) => l.id !== lead.id) },
      [to]: { ...c[to], total: c[to].total + 1, items: [{ ...lead, status: to, updatedAt: new Date().toISOString() }, ...c[to].items] },
    }));
    try {
      await api(`/leads/${lead.id}`, { method: 'PATCH', body: { status: to, ...(note && { note }) } });
      const msg = `${lead.name} moved to ${titleCase(to)}${to === 'READY_FOR_COUNSELLING' ? ' and handed to a counsellor' : ''}.`;
      // Simple stage changes can be undone from the toast; enrolment and handovers cannot.
      const undoable = !['ENROLLED', 'READY_FOR_COUNSELLING'].includes(to) && !NEEDS_REASON.includes(from);
      toast(msg, 'success', undoable ? { label: 'Undo', onClick: () => move({ ...lead, status: to }, from) } : undefined);
      if (to === 'READY_FOR_COUNSELLING') reload(); // show the counsellor it was given to
    } catch (e) {
      setError(e.message);
      reload();
    }
  }

  function drop(to, lead = dragging?.lead) {
    setOver(null);
    setDragging(null);
    if (!lead || lead.status === to) return;
    const d = { lead };
    if (d.lead.status === 'ENROLLED' && d.lead.enrolledStudentId) {
      setError('This lead already has a student account, so it stays in Enrolled.');
      return;
    }
    if (to === 'ENROLLED') return setEnrolling(d.lead);
    if (NEEDS_REASON.includes(to)) return setReasonFor({ lead: d.lead, to });
    move(d.lead, to);
  }

  if (!cols) return error ? <Alert>{error}</Alert> : <Loading />;

  return (
    <>
      <div className="mb-3 space-y-2"><Alert>{error}</Alert><Alert tone="success">{ok}</Alert></div>
      <p className="mb-3 text-xs text-slate-500">Drag a card to another column (or use <b>Move to…</b> on the card) to move the lead. Every move is saved to the lead&apos;s history.</p>
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex min-w-max gap-3">
          {COLUMNS.map((c) => {
            const col = cols[c.status] || { items: [], total: 0 };
            const isOver = over === c.status && dragging && dragging.lead.status !== c.status;
            return (
              <section key={c.status}
                onDragOver={(e) => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(c.status); } }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }}
                onDrop={(e) => { e.preventDefault(); drop(c.status); }}
                className={`flex w-64 shrink-0 flex-col rounded-xl border bg-slate-100/70 transition ${isOver ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200' : 'border-slate-200'}`}>
                <header className="rounded-t-xl border-b border-slate-200 bg-white px-3 py-2.5">
                  <div className={`mb-2 h-1 rounded-full ${c.bar}`} />
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-neutral-950">{c.label}</h3>
                    <span className="badge bg-slate-100 text-slate-600">{col.total}</span>
                  </div>
                </header>
                <div className="flex max-h-[calc(100vh-330px)] min-h-40 flex-col gap-2 overflow-y-auto p-2">
                  {col.items.map((l) => (
                    <article key={l.id} draggable
                      onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(l.id)); setDragging({ lead: l }); }}
                      onDragEnd={() => { setDragging(null); setOver(null); }}
                      className={`cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-300 hover:shadow active:cursor-grabbing ${dragging?.lead.id === l.id ? 'opacity-40' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/portal/leads/${l.id}`} className="text-sm font-semibold text-neutral-950 hover:text-brand-700" draggable={false}>{l.name}</Link>
                        <span className="shrink-0 text-[11px] text-slate-400" title="Days since last change">{daysSince(l.updatedAt)}d</span>
                      </div>
                      {l.organization && <p className="truncate text-xs text-slate-500">{l.organization}</p>}
                      <p className="mt-1 text-xs text-slate-600">{l.phone || l.email}</p>
                      {l.courseInterest && <p className="mt-1 truncate text-xs text-slate-500">Interest: {l.courseInterest}</p>}
                      <div className="mt-2 flex flex-wrap gap-1">
                        <span className="badge bg-slate-100 text-slate-600">{titleCase(l.source)}</span>
                        {l.enquiryType !== 'INDIVIDUAL' && <span className="badge bg-slate-100 text-slate-600">{titleCase(l.enquiryType)}</span>}
                      </div>
                      <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                        <div>TC: {l.telecaller?.name || <span className="text-amber-600">Unassigned</span>}{l.counsellor && <> · C: {l.counsellor.name}</>}</div>
                        {l.nextFollowUpAt && (
                          <div className={new Date(l.nextFollowUpAt) < new Date() && !['ENROLLED', 'LOST', 'NOT_INTERESTED'].includes(l.status) ? 'font-semibold text-red-600' : ''}>
                            Next call {fmtDateTime(l.nextFollowUpAt)}
                          </div>
                        )}
                        {!(l.status === 'ENROLLED' && l.enrolledStudentId) && (
                          <select aria-label={`Move ${l.name} to`} value="" onChange={(e) => e.target.value && drop(e.target.value, l)}
                            className="mt-2 w-full cursor-pointer rounded border border-slate-200 bg-white px-1.5 py-1 text-xs text-slate-600 hover:border-brand-300">
                            <option value="">Move to…</option>
                            {COLUMNS.filter((x) => x.status !== l.status).map((x) => <option key={x.status} value={x.status}>{x.label}</option>)}
                          </select>
                        )}
                      </div>
                    </article>
                  ))}
                  {!col.items.length && <p className="py-6 text-center text-xs text-slate-400">{isOver ? 'Drop here' : 'No leads'}</p>}
                  {col.total > col.items.length && <p className="py-1 text-center text-xs text-slate-400">+{col.total - col.items.length} more (use the list view to see all)</p>}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {enrolling && (
        <EnrollModal lead={enrolling} onClose={() => setEnrolling(null)}
          onDone={(m) => { setEnrolling(null); setOk(`${enrolling.name}: ${m}`); reload(); }} />
      )}
      {reasonFor && <ReasonModal {...reasonFor} onClose={() => setReasonFor(null)} onSave={(note) => { move(reasonFor.lead, reasonFor.to, note); setReasonFor(null); }} />}
    </>
  );
}

function ReasonModal({ lead, to, onClose, onSave }) {
  const [note, setNote] = useState('');
  return (
    <Modal open onClose={onClose} title={`Move ${lead.name} to ${titleCase(to)}`}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(note.trim()); }} className="space-y-3">
        <label className="block text-sm font-medium text-slate-700">Reason (optional)</label>
        <textarea className="input" rows={3} autoFocus value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="Joined another institute, fees too high, not reachable after 5 calls..." />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Move lead</button>
        </div>
      </form>
    </Modal>
  );
}
