'use client';
// The exam itself: instructions, then one question at a time with a timer.
// Answers are saved to the server as the student goes, and the paper is submitted when time runs out.
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, Loading, Alert, Modal, withUser } from '@/components/portal/ui';
import { fmtWhen, useNow, countdown, Outcome } from '@/components/portal/exam';

const LETTERS = 'ABCDEFGH';

function TakeExam() {
  const { id } = useParams();
  const { data, error, loading, reload, setData } = useApi(`/my-exams/${id}`);
  const [msg, setMsg] = useState('');
  const [starting, setStarting] = useState(false);

  if (loading && !data) return <Loading />;
  if (error) return <><Alert>{error}</Alert><Link href="/portal/my-exams" className="mt-4 inline-block text-sm text-brand-700">← My exams</Link></>;
  if (!data) return null;

  if (data.questions) return <Paper exam={data} onDone={(r) => setData(r)} />;

  const a = data.attempt;
  async function start() {
    setMsg(''); setStarting(true);
    try { await api(`/my-exams/${id}/start`, { method: 'POST' }); await reload(); } catch (e) { setMsg(e.message); }
    setStarting(false);
  }
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/portal/my-exams" className="text-sm text-brand-700">← My exams</Link>
      <div className="card mt-3 p-6">
        <h1 className="text-2xl font-bold text-neutral-950">{data.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{data.course ? `${data.course} · ` : ''}{data.durationMinutes} minutes · pass mark {data.passPercent}%</p>
        {a?.submittedAt ? (
          <div className="mt-6"><Outcome e={data} /></div>
        ) : data.phase === 'live' ? (
          <>
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
              <p className="font-semibold text-neutral-950">Before you start</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>You have <b>{data.durationMinutes} minutes</b> from the moment you click Start. The timer keeps running if you close the page.</li>
                <li><b>Single choice</b> questions have one right answer. <b>Multiple choice</b> questions score only when you tick every right option and no wrong one.</li>
                <li>Your answers are saved as you go. When time runs out the exam is submitted automatically.</li>
                <li>You can take this exam once. Start before {fmtWhen(data.joinUntil)}.</li>
              </ul>
              {data.description && <p className="mt-3 whitespace-pre-line">{data.description}</p>}
            </div>
            <Alert>{msg}</Alert>
            <button className="btn-primary mt-5 w-full py-3 text-base" disabled={starting} onClick={start}>{starting ? 'Starting…' : 'Start exam now'}</button>
          </>
        ) : data.phase === 'upcoming' ? (
          <p className="mt-5 text-sm text-slate-600">This exam opens on {fmtWhen(data.startAt)}. Come back then; the Start button will appear on My exams.</p>
        ) : (
          <p className="mt-5 text-sm text-slate-600">The time to start this exam is over. Please contact your exam coordinator.</p>
        )}
      </div>
    </div>
  );
}

function Paper({ exam, onDone }) {
  const qs = exam.questions;
  const [answers, setAnswers] = useState(() => exam.answers || {});
  const [i, setI] = useState(0);
  const [flagged, setFlagged] = useState(new Set());
  const [saved, setSaved] = useState({ at: null, state: 'idle' });
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [offset] = useState(() => new Date(exam.serverNow).getTime() - Date.now());
  const dirty = useRef(false);
  const latest = useRef(answers);
  useEffect(() => { latest.current = answers; }, [answers]);
  const now = useNow(500);
  const left = new Date(exam.attempt.deadlineAt).getTime() - (now + offset);

  const save = useCallback(async () => {
    if (!dirty.current) return;
    dirty.current = false;
    setSaved((s) => ({ ...s, state: 'saving' }));
    try {
      const r = await api(`/my-exams/${exam.id}/answers`, { method: 'PUT', body: { answers: latest.current } });
      setSaved({ at: r.savedAt, state: 'saved' });
    } catch (e) {
      dirty.current = true;
      setSaved((s) => ({ ...s, state: 'error' }));
      if (/submitted|Time is up/i.test(e.message)) window.location.reload();
    }
  }, [exam.id]);

  const submit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true); setErr('');
    try {
      const r = await api(`/my-exams/${exam.id}/submit`, { method: 'POST', body: { answers: latest.current } });
      onDone({ ...exam, ...r, questions: undefined });
    } catch (e) {
      setErr(e.message); setSubmitting(false);
      if (/already submitted/i.test(e.message)) window.location.reload();
    }
  }, [exam, onDone, submitting]);

  // Save a moment after each change, and every 20 seconds as a safety net.
  useEffect(() => { const t = setTimeout(save, 800); return () => clearTimeout(t); }, [answers, save]);
  useEffect(() => { const t = setInterval(save, 20_000); return () => clearInterval(t); }, [save]);
  useEffect(() => { if (left <= 0 && !submitting) submit(); }, [left, submitting, submit]);
  useEffect(() => {
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const q = qs[i];
  const picked = answers[q.id] || [];
  const choose = (k) => {
    dirty.current = true;
    setAnswers((a) => {
      const cur = a[q.id] || [];
      const next = q.type === 'SINGLE' ? [k] : cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k].sort();
      return { ...a, [q.id]: next };
    });
  };
  const answered = qs.filter((x) => (answers[x.id] || []).length).length;
  const low = left < 5 * 60_000;

  return (
    <div className="-mt-2">
      <div className="sticky top-16 z-10 -mx-4 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div>
          <p className="font-semibold text-neutral-950">{exam.title}</p>
          <p className="text-xs text-slate-500">
            {answered} of {qs.length} answered · {saved.state === 'saving' ? 'Saving…' : saved.state === 'error' ? <span className="text-red-600">Not saved, retrying</span> : saved.at ? `Saved ${new Date(saved.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}` : 'Answers save automatically'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`rounded-lg px-3 py-1.5 font-mono text-lg font-bold tabular-nums ${low ? 'bg-red-600 text-white' : 'bg-neutral-950 text-white'}`} aria-live="polite" title="Time left">
            {countdown(left)}
          </div>
          <button className="btn-primary" onClick={() => setConfirm(true)} disabled={submitting}>Submit</button>
        </div>
      </div>
      <Alert>{err}</Alert>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="card p-6">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Question {i + 1} of {qs.length} · {q.marks} mark{q.marks > 1 ? 's' : ''}</span>
            <span className={`badge ${q.type === 'SINGLE' ? 'bg-sky-100 text-sky-800' : 'bg-violet-100 text-violet-800'}`}>{q.type === 'SINGLE' ? 'Single choice: pick one' : 'Multiple choice: pick all that apply'}</span>
          </div>
          <p className="mt-4 text-lg whitespace-pre-line text-neutral-950">{q.text}</p>
          <div className="mt-5 space-y-2" role={q.type === 'SINGLE' ? 'radiogroup' : 'group'}>
            {q.options.map((o, k) => {
              const on = picked.includes(k);
              return (
                <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}>
                  <input type={q.type === 'SINGLE' ? 'radio' : 'checkbox'} name={`q${q.id}`} className="mt-1" checked={on} onChange={() => choose(k)} />
                  <span className="text-sm"><b className="mr-1 text-slate-500">{LETTERS[k]}.</b>{o}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <button className="btn-outline" disabled={i === 0} onClick={() => setI(i - 1)}>← Previous</button>
            <div className="flex gap-2">
              {picked.length > 0 && <button className="btn-ghost btn-sm" onClick={() => { dirty.current = true; setAnswers((a) => { const n = { ...a }; delete n[q.id]; return n; }); }}>Clear answer</button>}
              <button className={`btn-ghost btn-sm ${flagged.has(q.id) ? 'text-amber-700' : ''}`} onClick={() => { const n = new Set(flagged); if (n.has(q.id)) n.delete(q.id); else n.add(q.id); setFlagged(n); }}>
                {flagged.has(q.id) ? '★ Marked for review' : '☆ Mark for review'}
              </button>
            </div>
            {i < qs.length - 1 ? <button className="btn-primary" onClick={() => setI(i + 1)}>Next →</button> : <button className="btn-primary" onClick={() => setConfirm(true)}>Finish</button>}
          </div>
        </div>

        <aside className="card h-fit p-4">
          <p className="mb-3 text-sm font-semibold text-neutral-950">Questions</p>
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
            {qs.map((x, k) => {
              const done = (answers[x.id] || []).length > 0;
              return (
                <button key={x.id} onClick={() => setI(k)} aria-label={`Question ${k + 1}`}
                  className={`relative h-9 rounded-md text-sm font-semibold ring-1 transition ${k === i ? 'ring-2 ring-brand-500' : 'ring-slate-200'} ${done ? 'bg-brand-700 text-white' : 'bg-white text-slate-600'}`}>
                  {k + 1}
                  {flagged.has(x.id) && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>
          <div className="mt-4 space-y-1 text-xs text-slate-500">
            <p><span className="mr-1 inline-block h-3 w-3 rounded bg-brand-500 align-middle" /> Answered</p>
            <p><span className="mr-1 inline-block h-3 w-3 rounded ring-1 ring-slate-300 align-middle" /> Not answered</p>
            <p><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-amber-500 align-middle" /> Marked for review</p>
          </div>
        </aside>
      </div>

      {confirm && (
        <Modal open onClose={() => setConfirm(false)} title="Submit your exam?">
          <p className="text-sm text-slate-700">You have answered <b>{answered}</b> of <b>{qs.length}</b> questions{flagged.size > 0 && <> and marked <b>{flagged.size}</b> for review</>}. After you submit you cannot change your answers.</p>
          {answered < qs.length && <p className="mt-2 text-sm text-amber-700">{qs.length - answered} question{qs.length - answered > 1 ? 's are' : ' is'} still unanswered.</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-outline" onClick={() => setConfirm(false)}>Keep working</button>
            <button className="btn-primary" disabled={submitting} onClick={submit}>{submitting ? 'Submitting…' : 'Submit exam'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default withUser(TakeExam);
