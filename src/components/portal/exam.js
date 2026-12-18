'use client';
// Shared bits for the exam screens.
import { useEffect, useState } from 'react';
import { api, openFile } from '@/lib/api';
import { useApi, Alert, Field, Modal } from '@/components/portal/ui';

export const PHASE = {
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600' },
  upcoming: { label: 'Scheduled', cls: 'bg-sky-100 text-sky-800' },
  live: { label: 'Open now', cls: 'bg-emerald-100 text-emerald-800' },
  ending: { label: 'In progress (start closed)', cls: 'bg-amber-100 text-amber-800' },
  finished: { label: 'Finished', cls: 'bg-violet-100 text-violet-800' },
  closed: { label: 'Closed', cls: 'bg-neutral-900 text-white' },
};

export function PhaseBadge({ phase }) {
  const p = PHASE[phase] || PHASE.draft;
  return <span className={`badge ${p.cls}`}>{p.label}</span>;
}

export const fmtWhen = (d) => (d ? new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata', timeZoneName: 'short' }) : '-');

// <input type="datetime-local"> wants local time without a zone.
export const toLocalInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function ExamForm({ exam, onClose, onSaved }) {
  const { data: courses } = useApi('/courses');
  const [f, setF] = useState({
    title: exam?.title || '', description: exam?.description || '', courseId: exam?.courseId ? String(exam.courseId) : '',
    durationMinutes: String(exam?.durationMinutes || 90), passPercent: String(exam?.passPercent || 40),
    startAt: toLocalInput(exam?.startAt), joinWindowMinutes: String(exam?.joinWindowMinutes ?? 15),
    shuffleQuestions: exam?.shuffleQuestions ?? true, showResult: exam?.showResult ?? true,
  });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function save(e) {
    e.preventDefault();
    const body = {
      ...f, courseId: f.courseId ? Number(f.courseId) : null, durationMinutes: Number(f.durationMinutes), passPercent: Number(f.passPercent),
      joinWindowMinutes: Number(f.joinWindowMinutes), startAt: f.startAt ? new Date(f.startAt).toISOString() : null,
    };
    try {
      const saved = await api(exam ? `/exams/${exam.id}` : '/exams', { method: exam ? 'PATCH' : 'POST', body });
      onSaved(saved);
    } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title={exam ? 'Edit exam' : 'New exam'} wide>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Exam name" className="sm:col-span-2"><input className="input" required minLength={3} value={f.title} onChange={set('title')} placeholder="e.g. AWS Cloud Practitioner - Final Test" /></Field>
        <Field label="Course (optional, printed on the certificate)">
          <select className="input" value={f.courseId} onChange={set('courseId')}>
            <option value="">No course</option>
            {courses?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
        <Field label="Start date and time">
          <input className="input" type="datetime-local" value={f.startAt} onChange={set('startAt')} />
        </Field>
        <Field label="Time allowed">
          <div className="flex gap-2">
            {[60, 90, 120].map((m) => (
              <button type="button" key={m} onClick={() => setF({ ...f, durationMinutes: String(m) })}
                className={`rounded-lg px-3 text-sm font-medium ring-1 ${Number(f.durationMinutes) === m ? 'bg-neutral-950 text-white ring-neutral-950' : 'bg-white text-slate-600 ring-slate-200'}`}>{m}</button>
            ))}
            <input className="input" type="number" min="5" max="600" required value={f.durationMinutes} onChange={set('durationMinutes')} aria-label="Minutes" />
            <span className="self-center text-sm text-slate-500">min</span>
          </div>
        </Field>
        <Field label="Pass percentage">
          <div className="flex items-center gap-2">
            <input className="input" type="number" min="1" max="100" required value={f.passPercent} onChange={set('passPercent')} />
            <span className="text-sm text-slate-500">%</span>
          </div>
        </Field>
        <Field label="Students may start up to">
          <div className="flex items-center gap-2">
            <input className="input" type="number" min="0" max="600" required value={f.joinWindowMinutes} onChange={set('joinWindowMinutes')} />
            <span className="text-sm whitespace-nowrap text-slate-500">min after the start time</span>
          </div>
        </Field>
        <div className="space-y-2 self-end text-sm text-slate-700">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.shuffleQuestions} onChange={set('shuffleQuestions')} /> Show questions in a different order to each student</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.showResult} onChange={set('showResult')} /> Show the score to students right after they submit</label>
        </div>
        <Field label="Instructions for students (optional)" className="sm:col-span-2">
          <textarea className="input" rows={3} value={f.description} onChange={set('description')} placeholder="e.g. Each question has one or more correct answers. No negative marking." />
        </Field>
        <p className="text-xs text-slate-500 sm:col-span-2">
          Each student gets the full time from the moment they start. Multiple-choice questions score only when every correct option, and nothing else, is ticked.
        </p>
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">{exam ? 'Save changes' : 'Create exam'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export const countdown = (ms) => {
  if (ms <= 0) return '0:00';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
  if (d) return `${d}d ${h}h ${m}m`;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};


export function Outcome({ e }) {
  const a = e.attempt;
  if (!a) return <p className="text-sm text-slate-500">You did not take this exam.</p>;
  if (!a.submittedAt) return <p className="text-sm text-slate-500">Being submitted…</p>;
  if (a.resultHidden) return <p className="text-sm text-slate-600">Submitted {fmtWhen(a.submittedAt)}. Your result will be shared by the exam coordinator.</p>;
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className={`text-3xl font-extrabold ${a.passed ? 'text-emerald-600' : 'text-red-600'}`}>{a.percent}%</span>
        <span className="text-sm text-slate-500">{a.score}/{a.maxScore} marks · pass mark {e.passPercent}%</span>
      </div>
      <p className={`mt-1 text-sm font-semibold ${a.passed ? 'text-emerald-700' : 'text-red-700'}`}>{a.passed ? 'Passed' : 'Not passed'}{a.autoSubmitted && <span className="font-normal text-slate-500"> · submitted automatically when time ran out</span>}</p>
      {a.certificate && (
        <div className="mt-3 rounded-lg bg-brand-50 p-3">
          <p className="text-sm font-semibold text-neutral-950">Certificate {a.certificate.certNo}</p>
          <p className="text-xs text-slate-600">Verification code {a.certificate.verifyCode}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn-primary btn-sm" onClick={() => openFile(`/certificates/${a.certificate.id}/pdf`)}>View certificate</button>
            <button className="btn-outline btn-sm" onClick={() => openFile(`/certificates/${a.certificate.id}/pdf`, { download: true, filename: `${a.certificate.certNo}.pdf` })}>Download PDF</button>
          </div>
        </div>
      )}
    </div>
  );
}

