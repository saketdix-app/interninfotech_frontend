'use client';
// Admin / accounts: upload existing students with their courses, batches, fee plans and fees paid so far.
import Link from 'next/link';
import { useState } from 'react';
import { api, openFile, inr, titleCase } from '@/lib/api';
import { useAuth, hasRole } from '@/lib/auth';
import { PageHeader, Alert, withUser } from '@/components/portal/ui';
import { csvDownload } from '@/lib/csv';

const COLUMNS = [
  ['Name, Email, Phone', 'Required for a new student. The email is their login. Same email on two rows = one student in two courses.'],
  ['WhatsApp number, WhatsApp updates', 'Optional. Updates: Yes or No (default Yes). Number defaults to the phone.'],
  ['City, Parent name, Parent phone, Parent email', 'Optional.'],
  ['Course', 'Required. The course name exactly as on the Courses page.'],
  ['Batch', 'Optional. An active batch of that course, name as on the Batches page.'],
  ['Total fee, Discount', 'Total fee required. Commas and ₹ are fine.'],
  ['Fee plan', 'Lump sum or Installments. Leave empty for no due dates.'],
  ['Down payment, Monthly installments, First installment month', 'For Installments: e.g. 10000, 4, 2027-01. Installments are due by the 10th of each month.'],
  ['Paid till date, Paid on, Payment mode, Payment reference', 'Fees already paid for that course, as one payment with a receipt. Mode: UPI, Cash, Bank transfer, Card, Cheque, Online.'],
];

function ImportStudents() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [notify, setNotify] = useState(false);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  if (!hasRole(user, 'ADMIN', 'ACCOUNTS')) return <Alert>Only admin and accounts can upload students.</Alert>;

  const form = () => { const fd = new FormData(); fd.append('file', file); fd.append('notify', notify ? '1' : '0'); return fd; };
  async function check() {
    setErr(''); setResult(null); setBusy('check');
    try { setPreview(await api('/students/import/preview', { method: 'POST', form: form() })); } catch (e) { setErr(e.message); setPreview(null); }
    setBusy('');
  }
  async function run() {
    if (!confirm(`Create ${preview.students} student${preview.students === 1 ? '' : 's'} with ${preview.enrollments} enrollments and ${inr(preview.paidTotal)} of fees paid?`)) return;
    setErr(''); setBusy('import');
    try { setResult(await api('/students/import', { method: 'POST', form: form() })); setPreview(null); setFile(null); } catch (e) { setErr(e.message); }
    setBusy('');
  }
  const logins = () => csvDownload('student-logins.csv', [['Name', 'Email', 'Enrollment no.', 'Temporary password', 'Courses'], ...result.logins.map((l) => [l.name, l.email, l.enrollmentNo, l.password, l.courses])]);

  return (
    <>
      <Link href="/portal/students" className="text-sm text-brand-700">← Back to students</Link>
      <PageHeader title="Upload students" subtitle="Bring in existing students with their course, batch, fee plan and the fees they have already paid.">
        <button className="btn-outline" onClick={() => openFile('/students/import/template', { download: true, filename: 'students-upload-sample.csv' }).catch((e) => setErr(e.message))}>
          Download sample CSV
        </button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold text-neutral-950">1. Choose the file</h2>
            <p className="mt-1 text-sm text-slate-500">CSV or Excel (.xlsx), one row per student per course, up to 3,000 rows. Start from the sample file.</p>
            <label className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${file ? 'border-brand-400 bg-brand-50' : 'border-slate-300 hover:border-brand-400'}`}>
              <input type="file" className="sr-only" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); setResult(null); setErr(''); }} />
              {file ? <><span className="font-semibold text-neutral-950">{file.name}</span><span className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB · click to choose another file</span></>
                : <><span className="font-semibold text-brand-700">Click to choose a file</span><span className="text-xs text-slate-500">Excel (.xlsx) or CSV</span></>}
            </label>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-neutral-950">2. Messages</h2>
            <label className="mt-3 flex items-start gap-3 text-sm text-slate-700">
              <input type="checkbox" className="mt-1" checked={notify} onChange={(e) => { setNotify(e.target.checked); setResult(null); }} />
              <span>Send each new student their login, and their receipts, by email and WhatsApp.
                <span className="block text-xs text-slate-500">Leave this off to move old records in quietly. You can download the logins after the upload and share them yourself. Unpaid installments that are already past their date still get the normal weekly fee reminder.</span></span>
            </label>
            <div className="mt-4 flex justify-end">
              <button className="btn-primary" disabled={!file || busy} onClick={check}>{busy === 'check' ? 'Checking…' : 'Check file'}</button>
            </div>
          </div>

          <Alert>{err}</Alert>

          {result && (
            <div className="card border-emerald-300 p-5">
              <h2 className="font-semibold text-emerald-700">{result.imported} student{result.imported === 1 ? '' : 's'} uploaded</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                <li>{result.enrollmentsMade} enrollments and {result.receipts} receipts created.</li>
                <li>{result.notified ? 'Students were sent their login and receipts.' : 'No messages were sent to students.'}</li>
                {result.problemRows > 0 && <li className="text-amber-700">{result.problemRows} row{result.problemRows === 1 ? '' : 's'} with problems were skipped. Fix them and upload just those rows again.</li>}
                {result.failed.length > 0 && <li className="text-red-600">{result.failed.length} student{result.failed.length === 1 ? '' : 's'} could not be saved: {result.failed.map((f) => `${f.email} (${f.error})`).join('; ')}</li>}
              </ul>
              <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                <b>Download the logins now.</b> Temporary passwords are shown only once. Students should change theirs after signing in.
              </div>
              <div className="mt-4 flex gap-2">
                <button className="btn-primary btn-sm" onClick={logins}>Download logins (CSV)</button>
                <Link href="/portal/students" className="btn-outline btn-sm">See students</Link>
              </div>
            </div>
          )}

          {preview && (
            <div className="card p-5">
              <h2 className="font-semibold text-neutral-950">3. Check and upload</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Box label="Students ready" value={preview.students} tone="text-emerald-600" hint={`${preview.newStudents} new · ${preview.existingStudents} already in the system`} />
                <Box label="Enrollments" value={preview.enrollments} />
                <Box label="Fees paid (receipts)" value={inr(preview.paidTotal)} />
                <Box label="Rows with problems" value={preview.problemRows} tone={preview.problemRows ? 'text-red-600' : 'text-slate-400'} hint={preview.problemRows ? 'skipped' : ''} />
              </div>
              <p className="mt-4 text-xs text-slate-500">Columns used: {preview.matched.join(', ')}.{preview.ignored.length > 0 && <> Ignored: {preview.ignored.join(', ')}.</>}</p>

              {preview.problems.length > 0 && (
                <div className="mt-4 overflow-x-auto rounded-lg border border-red-200">
                  <table className="table">
                    <thead><tr><th>Row</th><th>Student</th><th>Course</th><th>Problem</th></tr></thead>
                    <tbody>
                      {preview.problems.map((p) => (
                        <tr key={p.row}><td className="text-xs">{p.row}</td><td>{p.name || '-'}<div className="text-xs text-slate-500">{p.email}</div></td><td className="text-xs">{p.course || '-'}</td><td className="text-xs text-red-600">{p.errors.join('; ')}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {preview.sample.length > 0 && <>
                <h3 className="mt-6 text-sm font-semibold text-slate-700">Ready to upload</h3>
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="table">
                    <thead><tr><th>Row</th><th>Student</th><th>Course / batch</th><th>Net fee</th><th>Plan</th><th>Paid</th><th>Balance</th></tr></thead>
                    <tbody>
                      {preview.sample.map((r) => (
                        <tr key={r.row}>
                          <td className="text-xs">{r.row}</td>
                          <td>{r.name}<div className="text-xs text-slate-500">{r.existing ? `Already a student (${r.existing.enrollmentNo})` : 'New student'}</div></td>
                          <td className="text-xs">{r.course}<div className="text-slate-500">{r.batch || 'No batch'}</div></td>
                          <td className="text-xs">{inr(r.net)}</td>
                          <td className="text-xs">{r.feePlan ? titleCase(r.feePlan) : '-'}</td>
                          <td className="text-xs text-emerald-700">{inr(r.paid)}</td>
                          <td className={`text-xs ${r.balance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>{r.balance > 0 ? inr(r.balance) : 'Paid'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>}

              <div className="mt-5 flex justify-end">
                <button className="btn-primary" disabled={!preview.students || busy} onClick={run}>
                  {busy === 'import' ? 'Uploading…' : `Upload ${preview.students} student${preview.students === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="card h-fit p-5 text-sm">
          <h2 className="font-semibold text-neutral-950">Columns in the file</h2>
          <dl className="mt-3 space-y-3">
            {COLUMNS.map(([k, v]) => <div key={k}><dt className="font-medium text-neutral-950">{k}</dt><dd className="text-xs text-slate-500">{v}</dd></div>)}
          </dl>
          <p className="mt-4 rounded-md bg-brand-50 p-3 text-xs text-brand-800">Each student gets a login and an enrollment number. If a student is already in the portal (same email), only the new courses are added. A student with any problem row is skipped as a whole, so their fees never end up half entered.</p>
        </aside>
      </div>
    </>
  );
}

function Box({ label, value, tone = 'text-neutral-950', hint }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-xl font-bold ${tone}`}>{value}</p>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default withUser(ImportStudents);
