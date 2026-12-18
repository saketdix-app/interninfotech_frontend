'use client';
import { Icon } from '@/components/portal/icons';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, openFile } from '@/lib/api';
import { useApi, Loading, Alert, Modal, Field, withUser } from '@/components/portal/ui';
import { ExamForm, PhaseBadge, fmtWhen } from '@/components/portal/exam';

const LETTERS = 'ABCDEFGH';

function ExamDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { data: exam, error, loading, reload } = useApi(`/exams/${id}`);
  const { data: res, reload: reloadResults } = useApi(`/exams/${id}/results`);
  const [msg, setMsg] = useState({ ok: '', error: '' });
  const [editing, setEditing] = useState(false);
  const [viewSet, setViewSet] = useState(null);

  if (loading && !exam) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!exam) return null;

  const run = async (fn, ok) => {
    setMsg({ ok: '', error: '' });
    try { await fn(); setMsg({ ok, error: '' }); reload(); reloadResults(); } catch (e) { setMsg({ ok: '', error: e.message }); }
  };
  const act = (path, ok, confirmText) => () => {
    if (confirmText && !window.confirm(confirmText)) return;
    run(() => api(`/exams/${id}/${path}`, { method: 'POST' }), ok);
  };
  const started = res?.stats.started > 0;
  const p = exam.phase;
  const hasQuestions = exam.sets.some((s) => s.questions);
  const steps = [
    { done: hasQuestions, label: 'Upload questions' },
    { done: exam.assignments.length > 0, label: 'Assign to batches or students' },
    { done: p !== 'draft', label: 'Schedule or start' },
  ];

  return (
    <>
      <Link href="/portal/exams" className="text-sm text-brand-700">← Exams</Link>
      <div className="mt-2 mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-neutral-950">{exam.title}</h1>
            <PhaseBadge phase={p} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {exam.course?.title ? `${exam.course.title} · ` : ''}{exam.durationMinutes} minutes · pass mark {exam.passPercent}% · {exam.assignedCount} students assigned
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {p !== 'closed' && <button className="btn-outline" onClick={() => setEditing(true)}>Edit</button>}
          {p === 'draft' && <button className="btn-primary" onClick={act('publish', 'Exam scheduled. Students have been told the date and time.')}>Schedule</button>}
          {['draft', 'upcoming'].includes(p) && !started && (
            <button className="btn-primary" onClick={act('start-now', 'Exam is open now. Students have been told.', `Open "${exam.title}" now? Students can start straight away and have ${exam.joinWindowMinutes} minutes to begin.`)}>Start now</button>
          )}
          {p === 'upcoming' && !started && <button className="btn-outline" onClick={act('unschedule', 'Moved back to draft.')}>Back to draft</button>}
          {['live', 'ending', 'finished'].includes(p) && (
            <button className="btn-dark" onClick={act('close', 'Exam closed.', 'Close this exam? Anyone still writing is submitted now with the answers saved so far.')}>Close exam</button>
          )}
          {p === 'draft' && !started && (
            <button className="btn-ghost text-red-600" onClick={() => window.confirm('Delete this exam and its questions?') && run(async () => { await api(`/exams/${id}`, { method: 'DELETE' }); router.push('/portal/exams'); }, '')}>Delete</button>
          )}
        </div>
      </div>
      <div className="mb-4 space-y-2"><Alert>{msg.error}</Alert><Alert tone="success">{msg.ok}</Alert></div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Info label="Starts" value={fmtWhen(exam.startAt)} />
        <Info label="Last time to start" value={fmtWhen(exam.joinUntil)} />
        <Info label="Latest finish" value={fmtWhen(exam.endsAt)} />
        <div className="card p-4">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Setup</p>
          <ol className="mt-1 space-y-0.5 text-sm">
            {steps.map((s, i) => <li key={s.label} className={s.done ? 'text-emerald-700' : 'text-slate-500'}>{s.done ? '✓' : `${i + 1}.`} {s.label}</li>)}
          </ol>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <QuestionSets exam={exam} locked={p === 'closed'} onChange={reload} onView={setViewSet} setMsg={setMsg} />
        <Assign exam={exam} onChange={() => { reload(); reloadResults(); }} setMsg={setMsg} />
      </div>

      <Results exam={exam} res={res} />

      {editing && <ExamForm exam={exam} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setMsg({ ok: 'Exam updated.', error: '' }); reload(); }} />}
      {viewSet && <SetView examId={id} set={viewSet} onClose={() => setViewSet(null)} />}
    </>
  );
}

function Info({ label, value }) {
  return (
    <div className="card p-4">
      <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-sm font-semibold text-neutral-950">{value}</p>
    </div>
  );
}

function QuestionSets({ exam, locked, onChange, onView, setMsg }) {
  const [file, setFile] = useState(null);
  const [setName, setSetName] = useState('');
  const [replace, setReplace] = useState(true);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const form = (extra) => {
    const fd = new FormData();
    fd.append('file', file); fd.append('setName', setName); fd.append('replace', String(replace));
    Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
    return fd;
  };
  async function check() {
    setErr(''); setBusy(true);
    try { setPreview(await api(`/exams/${exam.id}/questions/upload`, { method: 'POST', form: form({ preview: '1' }) })); } catch (e) { setErr(e.message); setPreview(null); }
    setBusy(false);
  }
  async function save() {
    setErr(''); setBusy(true);
    try {
      const r = await api(`/exams/${exam.id}/questions/upload`, { method: 'POST', form: form({}) });
      setMsg({ ok: `${r.added} questions uploaded (${r.sets.map((s) => `${s.name}: ${s.questions}`).join(', ')}).`, error: '' });
      setFile(null); setPreview(null); onChange();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const del = async (s) => {
    if (!window.confirm(`Delete ${s.name} and its ${s.questions} questions?`)) return;
    try { await api(`/exams/${exam.id}/sets/${s.id}`, { method: 'DELETE' }); onChange(); } catch (e) { setErr(e.message); }
  };
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-neutral-950">Question sets</h2>
        <button className="btn-ghost btn-sm text-brand-700" onClick={() => openFile('/exams/questions/template', { download: true, filename: 'exam-questions-template.csv' })}>Download CSV template</button>
      </div>
      {exam.sets.length > 0 && (
        <table className="table mt-3">
          <thead><tr><th>Set</th><th>Questions</th><th>Marks</th><th>Taken by</th><th></th></tr></thead>
          <tbody>
            {exam.sets.map((s) => (
              <tr key={s.id}>
                <td className="font-semibold">{s.name}</td>
                <td className="text-sm">{s.questions} <span className="text-xs text-slate-500">({s.single} single, {s.multiple} multiple)</span></td>
                <td className="text-sm">{s.totalMarks}</td>
                <td className="text-sm">{s.attempts}</td>
                <td className="text-right whitespace-nowrap">
                  <button className="btn-ghost btn-sm text-brand-700" onClick={() => onView(s)}>View</button>
                  {!s.attempts && !locked && <button className="btn-ghost btn-sm text-red-600" onClick={() => del(s)}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!locked && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="text-sm text-slate-600">
            Upload questions from a CSV or Excel file: one row per question with <b>Question</b>, <b>Type</b> (Single / Multiple), <b>Option A–F</b>, <b>Correct</b> (e.g. B or A,C) and <b>Marks</b>. A <b>Set</b> column puts questions into Set A, Set B and so on.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="input flex cursor-pointer items-center truncate text-sm text-slate-600">
              <input type="file" className="sr-only" accept=".csv,.xlsx" onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); setErr(''); }} />
              {file ? file.name : 'Choose file…'}
            </label>
            <input className="input" placeholder="Set name if the file has no Set column (e.g. Set A)" value={setName} onChange={(e) => { setSetName(e.target.value); setPreview(null); }} />
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Replace the questions already in these sets</label>
          {preview && (
            <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
              {preview.sets.map((s) => <p key={s.name}><b>{s.name}</b>: {s.questions} questions ({s.single} single, {s.multiple} multiple), {s.totalMarks} marks</p>)}
              {preview.errors.length > 0 && (
                <div className="mt-2 text-red-700">
                  <p className="font-semibold">{preview.errors.length} row{preview.errors.length > 1 ? 's need' : ' needs'} fixing before upload:</p>
                  <ul className="mt-1 list-disc pl-5 text-xs">
                    {preview.errors.slice(0, 20).map((e) => <li key={e.line}>Row {e.line}{e.question && ` (“${e.question}”)`}: {e.errors.join(', ')}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
          <div className="mt-3"><Alert>{err}</Alert></div>
          <div className="mt-3 flex justify-end gap-2">
            <button className="btn-outline btn-sm" disabled={!file || busy} onClick={check}>Check file</button>
            <button className="btn-primary btn-sm" disabled={!preview || preview.errors.length > 0 || !preview.sets.length || busy} onClick={save}>Upload questions</button>
          </div>
        </div>
      )}
    </section>
  );
}

function Assign({ exam, onChange, setMsg }) {
  const { data: batches } = useApi('/exams/lookup/batches');
  const [setId, setSetId] = useState('');
  const [mode, setMode] = useState('batches');
  const [picked, setPicked] = useState(new Set());
  const [q, setQ] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [students, setStudents] = useState([]);
  const [err, setErr] = useState('');
  const usable = exam.sets.filter((s) => s.questions);

  useEffect(() => {
    if (mode !== 'students') return;
    const t = setTimeout(() => {
      api(`/exams/lookup/students?${new URLSearchParams({ q, ...(batchFilter && { batchId: batchFilter }) })}`).then(setStudents).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, batchFilter, mode]);

  const toggle = (idv) => { const n = new Set(picked); if (n.has(idv)) n.delete(idv); else n.add(idv); setPicked(n); };
  const allOn = mode === 'students' && students.length > 0 && students.every((s) => picked.has(s.id));
  async function save() {
    setErr('');
    const sid = Number(setId || usable[0]?.id);
    if (!sid) return setErr('Upload a question set first');
    try {
      const body = { setId: sid, ...(mode === 'batches' ? { batchIds: [...picked] } : { studentIds: [...picked] }) };
      const r = await api(`/exams/${exam.id}/assign`, { method: 'POST', body });
      setMsg({ ok: `Assigned. ${r.assignedStudents} students now have this exam${r.newStudents ? ` (${r.newStudents} new)` : ''}.`, error: '' });
      setPicked(new Set()); onChange();
    } catch (e) { setErr(e.message); }
  }
  const remove = async (a) => {
    try { await api(`/exams/${exam.id}/assignments/${a.id}`, { method: 'DELETE' }); onChange(); } catch (e) { setErr(e.message); }
  };

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-neutral-950">Who takes it</h2>
      {exam.assignments.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {exam.assignments.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <span>
                {a.batch ? <>Batch <b>{a.batch.name}</b> <span className="text-xs text-slate-500">({a.batch._count.students} students{!a.batch.isActive && ', inactive'})</span></>
                  : <>Student <b>{a.student.name}</b> <span className="font-mono text-xs text-slate-500">{a.student.enrollmentNo}</span></>}
              </span>
              <span className="flex items-center gap-2">
                <span className="badge bg-brand-100 text-brand-800">{a.set.name}</span>
                {exam.phase !== 'closed' && <button className="btn-ghost btn-sm text-red-600" onClick={() => remove(a)} aria-label="Remove"><Icon name="close" size={16} /></button>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {exam.phase !== 'closed' && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          {!usable.length ? <p className="text-sm text-slate-500">Upload a question set first, then assign it here.</p> : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Question set">
                  <select className="input" value={setId || usable[0].id} onChange={(e) => setSetId(e.target.value)}>
                    {usable.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.questions} questions)</option>)}
                  </select>
                </Field>
                <Field label="Give it to">
                  <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-slate-200">
                    {[['batches', 'Whole batches'], ['students', 'Selected students']].map(([k, l]) => (
                      <button key={k} type="button" onClick={() => { setMode(k); setPicked(new Set()); }}
                        className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${mode === k ? 'bg-neutral-950 text-white' : 'text-slate-600'}`}>{l}</button>
                    ))}
                  </div>
                </Field>
              </div>
              {mode === 'batches' ? (
                <div className="mt-3 max-h-56 space-y-1 overflow-y-auto">
                  {batches?.map((b) => (
                    <label key={b.id} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-200">
                      <input type="checkbox" checked={picked.has(b.id)} onChange={() => toggle(b.id)} />
                      <span className="flex-1">{b.name} <span className="text-xs text-slate-500">{b.course?.title} · {b._count.students} students</span></span>
                    </label>
                  ))}
                  {batches && !batches.length && <p className="text-sm text-slate-500">No active batches.</p>}
                </div>
              ) : (
                <>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input className="input" placeholder="Search name, email or enrollment no." value={q} onChange={(e) => setQ(e.target.value)} />
                    <select className="input" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}>
                      <option value="">All students</option>
                      {batches?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                    <input type="checkbox" checked={allOn} onChange={() => { const n = new Set(picked); students.forEach((s) => (allOn ? n.delete(s.id) : n.add(s.id))); setPicked(n); }} />
                    Select all shown ({students.length})
                  </label>
                  <div className="mt-1 max-h-56 space-y-1 overflow-y-auto">
                    {students.map((s) => (
                      <label key={s.id} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-200">
                        <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
                        <span className="flex-1">{s.name} <span className="font-mono text-xs text-brand-700">{s.enrollmentNo}</span>
                          <span className="block text-xs text-slate-500">{s.email}{s.batchMemberships.length > 0 && ` · ${s.batchMemberships.map((m) => m.batch.name).join(', ')}`}</span></span>
                      </label>
                    ))}
                  </div>
                </>
              )}
              <div className="mt-3"><Alert>{err}</Alert></div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">{picked.size} selected. A student picked by name gets this set even if their batch has another one.</span>
                <button className="btn-primary btn-sm" disabled={!picked.size} onClick={save}>Assign</button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

const STATUS = {
  PASSED: 'bg-emerald-100 text-emerald-800', FAILED: 'bg-red-100 text-red-700', IN_PROGRESS: 'bg-amber-100 text-amber-800',
  SUBMITTING: 'bg-amber-100 text-amber-800', NOT_STARTED: 'bg-slate-100 text-slate-500',
};

function Results({ exam, res }) {
  if (!res) return null;
  const s = res.stats;
  return (
    <section className="card mt-6 overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="font-semibold text-neutral-950">Results</h2>
          <p className="text-sm text-slate-500">
            {s.submitted} of {s.assigned} submitted · {s.passed} passed · {s.failed} not passed{s.average != null && ` · average ${s.average}% · highest ${s.highest}%`}
          </p>
        </div>
        <button className="btn-outline btn-sm" onClick={() => openFile(`/exams/${exam.id}/results.csv`, { download: true, filename: `results-${exam.id}.csv` })}>Export CSV</button>
      </div>
      {!res.rows.length ? <p className="p-5 text-sm text-slate-500">Nobody is assigned yet.</p> : (
        <table className="table">
          <thead><tr><th>Student</th><th>Set</th><th>Status</th><th>Score</th><th>Submitted</th><th>Certificate</th></tr></thead>
          <tbody>
            {res.rows.map((r) => (
              <tr key={r.student.id}>
                <td><p className="font-medium">{r.student.name}</p><p className="font-mono text-xs text-slate-500">{r.student.enrollmentNo}</p></td>
                <td className="text-sm">{r.set}</td>
                <td><span className={`badge ${STATUS[r.status]}`}>{r.status.replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span></td>
                <td className="text-sm">{r.percent != null ? <><b>{r.percent}%</b> <span className="text-xs text-slate-500">({r.score}/{r.maxScore})</span></> : '-'}</td>
                <td className="text-xs">{fmtWhen(r.submittedAt)}{r.autoSubmitted && <span className="block text-amber-700">auto-submitted</span>}</td>
                <td className="text-xs">
                  {r.certificate ? <button className="text-brand-700 hover:underline" onClick={() => openFile(`/certificates/${r.certificate.id}/pdf`)}>{r.certificate.certNo}</button> : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function SetView({ examId, set, onClose }) {
  const { data } = useApi(`/exams/${examId}/sets/${set.id}`);
  return (
    <Modal open onClose={onClose} title={`${set.name} - ${set.questions} questions`} wide>
      {!data ? <Loading /> : (
        <ol className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          {data.questions.map((q, i) => (
            <li key={q.id} className="rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-medium text-neutral-950">{i + 1}. {q.text}</p>
              <p className="mt-0.5 text-xs text-slate-500">{q.type === 'SINGLE' ? 'Single choice' : 'Multiple choice'} · {q.marks} mark{q.marks > 1 ? 's' : ''}</p>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {q.options.map((o, k) => (
                  <li key={k} className={`rounded px-2 py-1 text-sm ${q.correct.includes(k) ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-slate-700'}`}>
                    {LETTERS[k]}. {o}{q.correct.includes(k) && ' ✓'}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className="mt-2 text-xs text-slate-500">Explanation: {q.explanation}</p>}
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}

export default withUser(ExamDetail);
