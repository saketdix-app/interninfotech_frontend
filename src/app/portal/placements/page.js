'use client';
import { useEffect, useState } from 'react';
import { api, openFile, fmtDate, isoDateTime } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Empty, Modal, Field, StatusBadge, withUser } from '@/components/portal/ui';
import { fmtWhen, toLocalInput } from '@/components/portal/exam';
import { useSort, SortTh, exportCsv } from '@/lib/table';
import { toast } from '@/lib/toast';

const MODES = { IN_PERSON: 'In person', ONLINE: 'Online', PHONE: 'Phone call' };
const PLACEMENT = {
  open: ['Open', 'bg-slate-100 text-slate-600'],
  interviewing: ['Interviewing', 'bg-indigo-100 text-indigo-700'],
  placed: ['Placed', 'bg-emerald-100 text-emerald-700'],
};
const TABS = [['ready', 'Ready for placement'], ['certified', 'All certified'], ['interviews', 'Interviews']];
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function PlacementsPage() {
  const [tab, setTab] = useState('ready');
  const [status, setStatus] = useState('');
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (TABS.some(([k]) => k === p.get('tab'))) setTab(p.get('tab'));
    if (p.get('status')) setStatus(p.get('status'));
  }, []);
  return (
    <>
      <PageHeader title="Placements" subtitle="Students who finished a batch and earned a certificate show up here on their own. Schedule interviews and record who was selected." />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`badge px-3 py-1.5 ${tab === k ? 'bg-neutral-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>
        ))}
      </div>
      {tab === 'interviews' ? <Interviews status={status} setStatus={setStatus} /> : <Students key={tab} view={tab} />}
    </>
  );
}

function Students({ view }) {
  const [q, setQ] = useState('');
  const [placement, setPlacement] = useState('');
  const [n, setN] = useState(0);
  const { data, error, loading } = useApi(`/placements/students?view=${view}&q=${encodeURIComponent(q)}${placement ? `&placement=${placement}` : ''}`, n);
  const [picked, setPicked] = useState([]);
  const [scheduling, setScheduling] = useState(null);
  const { sorted: rows, sort, toggle: onSort } = useSort(data, undefined, {
    certs: (r) => r.certificates.length, batches: (r) => r.completedBatches.map((b) => b.name).join(', '), placement: (r) => r.placement,
  });
  const allShown = rows.length > 0 && rows.every((s) => picked.includes(s.id));
  const toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const toggleAll = () => setPicked(allShown ? picked.filter((id) => !rows.some((s) => s.id === id)) : [...new Set([...picked, ...rows.map((s) => s.id)])]);
  const COLS = [['Enrollment no.', (r) => r.enrollmentNo], ['Name', (r) => r.name], ['Email', (r) => r.email], ['Phone', (r) => r.phone], ['City', (r) => r.city], ['Qualification', (r) => r.qualification],
    ['Certificates', (r) => r.certificates.map((c) => `${c.exam} (${c.percent}%)`).join(' | ')], ['Completed batches', (r) => r.completedBatches.map((b) => b.name).join(' | ')],
    ['Placement', (r) => PLACEMENT[r.placement][0]], ['Placed at', (r) => r.placedAt], ['Interviews', (r) => r.interviews]];
  const doExport = (list, name) => { exportCsv(name, COLS, list); toast(`Exported ${plural(list.length, 'student')}`); };
  const pickedRows = (data || []).filter((s) => picked.includes(s.id));
  const openCert = (id) => openFile(`/certificates/${id}/pdf`).catch((e) => toast(e.message, 'error'));

  return (
    <>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-4">
        <input className="input sm:col-span-2" placeholder="Search name, email, phone or enrollment no." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={placement} onChange={(e) => setPlacement(e.target.value)}>
          <option value="">Any placement status</option>
          <option value="open">Open (no interview yet)</option>
          <option value="interviewing">Interview scheduled</option>
          <option value="placed">Placed</option>
        </select>
        <button className="btn-ghost btn-sm justify-self-end" onClick={() => doExport(rows, `placement-${view}.csv`)} disabled={!rows.length}>⇩ Export CSV</button>
        <p className="text-xs text-slate-500 sm:col-span-4">
          {view === 'ready'
            ? 'Students with at least one certificate whose batch is completed (marked inactive or past its end date).'
            : 'Every student with a certificate, including those whose batch is still running.'}
        </p>
      </div>
      {picked.length > 0 && (
        <div className="anim-pop sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-3 rounded-md bg-neutral-950 px-4 py-3 text-sm text-white shadow-lg">
          <span className="font-semibold">{picked.length} selected</span>
          <button className="btn-primary btn-sm" onClick={() => setScheduling(pickedRows)}>Schedule interview</button>
          <button className="btn btn-sm bg-white/10 text-white hover:bg-white/20" onClick={() => doExport(pickedRows, 'placement-selected.csv')}>Export selected</button>
          <button className="ml-auto text-neutral-300 hover:text-white" onClick={() => setPicked([])}>Clear selection</button>
        </div>
      )}
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !rows.length ? (
        <Empty>{q || placement ? 'No students match these filters.' : view === 'ready' ? 'No students are ready yet. Students appear here once they have a certificate and their batch is completed.' : 'No student has a certificate yet.'}</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr>
              <th className="w-8"><input type="checkbox" aria-label="Select all" checked={allShown} onChange={toggleAll} /></th>
              <SortTh label="Student" k="name" sort={sort} onSort={onSort} />
              <SortTh label="Certificates" k="certs" sort={sort} onSort={onSort} />
              <SortTh label="Batches" k="batches" sort={sort} onSort={onSort} />
              <SortTh label="Placement" k="placement" sort={sort} onSort={onSort} />
              <th>Alerts</th><th />
            </tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className={picked.includes(s.id) ? 'bg-brand-50' : 'hover:bg-slate-50'}>
                  <td><input type="checkbox" aria-label={`Select ${s.name}`} checked={picked.includes(s.id)} onChange={() => toggle(s.id)} /></td>
                  <td>
                    <span className="font-semibold text-neutral-950">{s.name}</span>
                    <div className="text-xs text-slate-500">{s.enrollmentNo && <span className="font-mono font-semibold text-brand-700">{s.enrollmentNo} · </span>}{s.email}{s.phone ? ` · ${s.phone}` : ''}</div>
                    {(s.qualification || s.city) && <div className="text-xs text-slate-400">{[s.qualification, s.city].filter(Boolean).join(' · ')}</div>}
                  </td>
                  <td className="text-xs">
                    {s.certificates.map((c) => (
                      <button key={c.id} type="button" onClick={() => openCert(c.id)} title={`${c.certNo} · issued ${fmtDate(c.issuedAt)}`} className="mr-1 mb-1 inline-block badge bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100">
                        {c.course || c.exam} · {c.percent}%
                      </button>
                    ))}
                  </td>
                  <td className="text-xs">
                    {s.completedBatches.map((b) => <span key={b.id} className="mr-1 mb-1 inline-block badge bg-sky-100 text-sky-700" title="Completed">{b.name} ✓</span>)}
                    {s.runningBatches.map((b) => <span key={b.id} className="mr-1 mb-1 inline-block badge bg-brand-100 text-brand-800" title="Still running">{b.name}</span>)}
                    {!s.completedBatches.length && !s.runningBatches.length && '-'}
                  </td>
                  <td className="text-xs">
                    <span className={`badge ${PLACEMENT[s.placement][1]}`}>{PLACEMENT[s.placement][0]}</span>
                    {s.placedAt && <div className="mt-1 text-slate-500">at {s.placedAt}</div>}
                    {s.interviews > 0 && <div className="mt-1 text-slate-400">{plural(s.interviews, 'interview')}{s.upcoming ? `, ${s.upcoming} open` : ''}</div>}
                  </td>
                  <td className="text-xs whitespace-nowrap text-slate-500">{s.whatsapp ? 'WhatsApp ✓' : 'WhatsApp –'}<br />{s.emailOn ? 'Email ✓' : 'Email –'}</td>
                  <td className="text-right"><button className="btn-outline btn-sm" onClick={() => setScheduling([s])}>Schedule</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {scheduling && (
        <ScheduleModal students={scheduling} onClose={() => setScheduling(null)}
          onDone={(r) => {
            setScheduling(null); setPicked([]); setN((x) => x + 1);
            toast(r.scheduled
              ? `Scheduled ${plural(r.scheduled, 'interview')}${r.alreadyScheduled ? ` (${r.alreadyScheduled} already had this interview)` : ''}. Students are being notified.`
              : 'These students already have this interview scheduled.', r.scheduled ? 'success' : 'error');
          }} />
      )}
    </>
  );
}

function Interviews({ status, setStatus }) {
  const [q, setQ] = useState('');
  const [n, setN] = useState(0);
  const { data, error, loading } = useApi(`/placements/interviews?status=${status}&q=${encodeURIComponent(q)}`, n);
  const [picked, setPicked] = useState([]);
  const [editing, setEditing] = useState(null);
  const [result, setResult] = useState(null);
  const { sorted: rows, sort, toggle: onSort } = useSort(data, undefined, {
    student: (r) => r.student.name, when: (r) => new Date(r.scheduledAt).getTime(),
  });
  const [now] = useState(() => Date.now());
  const allShown = rows.length > 0 && rows.every((s) => picked.includes(s.id));
  const toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const toggleAll = () => setPicked(allShown ? picked.filter((id) => !rows.some((s) => s.id === id)) : [...new Set([...picked, ...rows.map((s) => s.id)])]);
  const COLS = [['Enrollment no.', (r) => r.student.enrollmentNo], ['Student', (r) => r.student.name], ['Email', (r) => r.student.email], ['Phone', (r) => r.student.phone],
    ['Company', (r) => r.company], ['Job role', (r) => r.jobRole], ['Date & time', (r) => isoDateTime(r.scheduledAt)], ['Mode', (r) => MODES[r.mode]], ['Venue / link', (r) => r.location],
    ['Status', (r) => r.status], ['Result note', (r) => r.resultNote], ['Scheduled by', (r) => r.createdBy?.name]];
  const doExport = (list, name) => { exportCsv(name, COLS, list); toast(`Exported ${plural(list.length, 'interview')}`); };
  const reopen = async (id) => {
    try { await api('/placements/interviews/status', { method: 'POST', body: { ids: [id], status: 'SCHEDULED' } }); toast('Set back to scheduled'); setN((x) => x + 1); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {[['', 'All'], ['SCHEDULED', 'Scheduled'], ['SELECTED', 'Selected'], ['REJECTED', 'Not selected'], ['CANCELLED', 'Cancelled']].map(([k, l]) => (
          <button key={k} onClick={() => { setStatus(k); setPicked([]); }} className={`badge px-3 py-1.5 ${status === k ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>
        ))}
      </div>
      <div className="card mb-4 flex flex-wrap items-center gap-3 p-4">
        <input className="input flex-1" placeholder="Search student, company or job role" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-ghost btn-sm" onClick={() => doExport(rows, 'interviews.csv')} disabled={!rows.length}>⇩ Export CSV</button>
      </div>
      {picked.length > 0 && (
        <div className="anim-pop sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-3 rounded-md bg-neutral-950 px-4 py-3 text-sm text-white shadow-lg">
          <span className="font-semibold">{picked.length} selected</span>
          <button className="btn btn-sm bg-emerald-500 text-white hover:bg-emerald-600" onClick={() => setResult({ ids: picked, status: 'SELECTED' })}>Mark selected</button>
          <button className="btn btn-sm bg-red-500 text-white hover:bg-red-600" onClick={() => setResult({ ids: picked, status: 'REJECTED' })}>Mark not selected</button>
          <button className="btn btn-sm bg-white/10 text-white hover:bg-white/20" onClick={() => setResult({ ids: picked, status: 'CANCELLED' })}>Cancel interviews</button>
          <button className="btn btn-sm bg-white/10 text-white hover:bg-white/20" onClick={() => doExport(rows.filter((r) => picked.includes(r.id)), 'interviews-selected.csv')}>Export selected</button>
          <button className="ml-auto text-neutral-300 hover:text-white" onClick={() => setPicked([])}>Clear selection</button>
        </div>
      )}
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !rows.length ? <Empty>No interviews here yet. Schedule one from “Ready for placement”.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr>
              <th className="w-8"><input type="checkbox" aria-label="Select all" checked={allShown} onChange={toggleAll} /></th>
              <SortTh label="Student" k="student" sort={sort} onSort={onSort} />
              <SortTh label="Company & role" k="company" sort={sort} onSort={onSort} />
              <SortTh label="When" k="when" sort={sort} onSort={onSort} />
              <th>Where</th><SortTh label="Status" k="status" sort={sort} onSort={onSort} /><th />
            </tr></thead>
            <tbody>
              {rows.map((i) => {
                const due = i.status === 'SCHEDULED' && new Date(i.scheduledAt).getTime() < now;
                return (
                  <tr key={i.id} className={picked.includes(i.id) ? 'bg-brand-50' : 'hover:bg-slate-50'}>
                    <td><input type="checkbox" aria-label={`Select ${i.student.name}`} checked={picked.includes(i.id)} onChange={() => toggle(i.id)} /></td>
                    <td>
                      <span className="font-semibold text-neutral-950">{i.student.name}</span>
                      <div className="text-xs text-slate-500">{i.student.enrollmentNo && <span className="font-mono font-semibold text-brand-700">{i.student.enrollmentNo} · </span>}{i.student.phone || i.student.email}</div>
                    </td>
                    <td><span className="font-medium text-neutral-950">{i.company}</span><div className="text-xs text-slate-500">{i.jobRole}</div></td>
                    <td className="text-xs whitespace-nowrap">{fmtWhen(i.scheduledAt)}{due && <span className="mt-0.5 block w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Needs result</span>}</td>
                    <td className="max-w-[14rem] text-xs text-slate-600"><span className="font-medium">{MODES[i.mode]}</span>{i.location && <div className="truncate" title={i.location}>{i.location}</div>}</td>
                    <td className="text-xs"><StatusBadge status={i.status} />{i.resultNote && <div className="mt-1 max-w-[12rem] truncate text-slate-400" title={i.resultNote}>{i.resultNote}</div>}</td>
                    <td className="text-right whitespace-nowrap">
                      {i.status === 'SCHEDULED' ? (
                        <div className="flex justify-end gap-1">
                          <button className="btn btn-sm bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100" onClick={() => setResult({ ids: [i.id], status: 'SELECTED', name: i.student.name })}>Selected</button>
                          <button className="btn btn-sm bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100" onClick={() => setResult({ ids: [i.id], status: 'REJECTED', name: i.student.name })}>Rejected</button>
                          <button className="btn-ghost btn-sm" onClick={() => setEditing(i)}>Edit</button>
                        </div>
                      ) : (
                        <button className="btn-ghost btn-sm" onClick={() => reopen(i.id)} title="Undo the result (the student is not told)">Undo</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ScheduleModal interview={editing} students={[editing.student]} onClose={() => setEditing(null)}
          onDone={() => { setEditing(null); setN((x) => x + 1); toast('Interview updated'); }}
          onCancelInterview={() => { setResult({ ids: [editing.id], status: 'CANCELLED', name: editing.student.name }); setEditing(null); }} />
      )}
      {result && (
        <ResultModal {...result} onClose={() => setResult(null)}
          onDone={(r) => { setResult(null); setPicked([]); setN((x) => x + 1); toast(`Updated ${plural(r.updated, 'interview')}${r.unchanged ? ` (${r.unchanged} already had this status)` : ''}`); }} />
      )}
    </>
  );
}

function ScheduleModal({ students, interview, onClose, onDone, onCancelInterview }) {
  const [f, setF] = useState({
    company: interview?.company || '', jobRole: interview?.jobRole || '', scheduledAt: toLocalInput(interview?.scheduledAt),
    mode: interview?.mode || 'IN_PERSON', location: interview?.location || '', notes: interview?.notes || '', notify: true,
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const body = { ...f, scheduledAt: new Date(f.scheduledAt).toISOString(), location: f.mode === 'PHONE' ? f.location || null : f.location };
    try {
      const r = interview
        ? await api(`/placements/interviews/${interview.id}`, { method: 'PATCH', body })
        : await api('/placements/interviews', { method: 'POST', body: { ...body, studentIds: students.map((s) => s.id) } });
      onDone(r);
    } catch (e2) { setErr(e2.message); setBusy(false); }
  }
  const who = students.length === 1 ? students[0].name : `${students.length} students`;
  return (
    <Modal open onClose={onClose} title={interview ? `Edit interview for ${who}` : `Schedule interview for ${who}`}>
      <form onSubmit={save} className="space-y-3">
        {students.length > 1 && (
          <p className="max-h-20 overflow-y-auto rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{students.map((s) => s.name).join(', ')}</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Company"><input className="input" required maxLength={150} value={f.company} onChange={set('company')} placeholder="e.g. Infosys" /></Field>
          <Field label="Job role"><input className="input" required maxLength={150} value={f.jobRole} onChange={set('jobRole')} placeholder="e.g. Junior Developer" /></Field>
          <Field label="Date & time"><input className="input" type="datetime-local" required value={f.scheduledAt} onChange={set('scheduledAt')} /></Field>
          <Field label="Mode">
            <select className="input" value={f.mode} onChange={set('mode')}>
              {Object.entries(MODES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
        {f.mode !== 'PHONE' && (
          <Field label={f.mode === 'ONLINE' ? 'Meeting link' : 'Venue / address'}>
            <input className="input" maxLength={1000} value={f.location} onChange={set('location')} placeholder={f.mode === 'ONLINE' ? 'https://meet.google.com/…' : 'Office address, floor, contact person'} />
          </Field>
        )}
        <Field label="Note for the student (optional)">
          <textarea className="input" rows={2} maxLength={2000} value={f.notes} onChange={set('notes')} placeholder="e.g. Bring two copies of your resume and your certificate." />
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={f.notify} onChange={set('notify')} />
          {interview ? 'Tell the student about the change' : `Tell the student${students.length > 1 ? 's' : ''} now`} (portal, email, and WhatsApp if they opted in)
        </label>
        <Alert>{err}</Alert>
        <div className="flex flex-wrap justify-end gap-2">
          {onCancelInterview && <button type="button" className="btn-ghost mr-auto text-red-600" onClick={onCancelInterview}>Cancel interview</button>}
          <button type="button" className="btn-outline" onClick={onClose}>Close</button>
          <button className="btn-primary" disabled={busy} data-loading={busy || undefined}>{busy ? 'Saving…' : interview ? 'Save changes' : `Schedule${students.length > 1 ? ` ${students.length} interviews` : ''}`}</button>
        </div>
      </form>
    </Modal>
  );
}

const RESULT_COPY = {
  SELECTED: { title: 'Mark as selected', button: 'Mark selected', cls: 'bg-emerald-600 text-white hover:bg-emerald-700', hint: 'e.g. Offer letter will be emailed by HR. Joining date to be confirmed.' },
  REJECTED: { title: 'Mark as not selected', button: 'Mark not selected', cls: 'bg-red-600 text-white hover:bg-red-700', hint: 'Optional feedback for the student, e.g. Work on DSA basics.' },
  CANCELLED: { title: 'Cancel interview', button: 'Cancel interview', cls: 'bg-neutral-900 text-white hover:bg-neutral-800', hint: 'Optional reason, e.g. The company postponed the drive.' },
};

function ResultModal({ ids, status, name, onClose, onDone }) {
  const [note, setNote] = useState('');
  const [notify, setNotify] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const c = RESULT_COPY[status];
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try { onDone(await api('/placements/interviews/status', { method: 'POST', body: { ids, status, note: note || null, notify } })); } catch (e2) { setErr(e2.message); setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={`${c.title}: ${name || plural(ids.length, 'interview')}`}>
      <form onSubmit={save} className="space-y-3">
        <Field label="Message to the student (optional)">
          <textarea className="input" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={c.hint} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Tell the student{ids.length > 1 ? 's' : ''} (portal, email, and WhatsApp if they opted in)
        </label>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Close</button>
          <button className={`btn ${c.cls}`} disabled={busy} data-loading={busy || undefined}>{busy ? 'Saving…' : c.button}</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(PlacementsPage);
