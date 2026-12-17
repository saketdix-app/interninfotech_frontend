'use client';
// Admin: upload many leads at once from a CSV or Excel file.
import Link from 'next/link';
import { useState } from 'react';
import { api, openFile, titleCase } from '@/lib/api';
import { useAuth, hasRole } from '@/lib/auth';
import { useApi, PageHeader, Alert, Field, withUser } from '@/components/portal/ui';

const SOURCES = ['IMPORT', 'WEBSITE', 'LINKEDIN', 'META', 'WHATSAPP', 'MANUAL', 'REFERRAL', 'WALK_IN', 'OTHER'];
const FIELD_LABEL = {
  name: 'Name', firstName: 'First name', lastName: 'Last name', phone: 'Phone', email: 'Email', city: 'City', source: 'Source',
  enquiryType: 'Type', organization: 'Organization', designation: 'Designation', teamSize: 'Team size',
  courseInterest: 'Course interest', message: 'Notes', campaign: 'Campaign',
};

function ImportLeads() {
  const { user } = useAuth();
  const { data: tcs } = useApi('/users/directory?role=TELECALLER');
  const [file, setFile] = useState(null);
  const [opts, setOpts] = useState({ source: 'IMPORT', enquiryType: 'INDIVIDUAL', campaign: '', assign: 'auto', skipDuplicates: true });
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  if (!hasRole(user, 'ADMIN')) return <Alert>Only an admin can upload leads.</Alert>;

  const form = () => {
    const fd = new FormData();
    fd.append('file', file);
    Object.entries(opts).forEach(([k, v]) => fd.append(k, String(v)));
    return fd;
  };
  const set = (k) => (e) => { setOpts({ ...opts, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setResult(null); };

  async function check() {
    setErr(''); setResult(null); setBusy('check');
    try { setPreview(await api('/leads/import/preview', { method: 'POST', form: form() })); } catch (e) { setErr(e.message); setPreview(null); }
    setBusy('');
  }
  async function run() {
    setErr(''); setBusy('import');
    try { setResult(await api('/leads/import', { method: 'POST', form: form() })); setPreview(null); setFile(null); } catch (e) { setErr(e.message); }
    setBusy('');
  }
  const ready = preview ? preview.total - preview.invalid - (opts.skipDuplicates ? preview.duplicates : 0) : 0;

  return (
    <>
      <Link href="/portal/leads" className="text-sm text-brand-700">← Back to leads</Link>
      <PageHeader title="Upload leads" subtitle="Add many leads at once from an Excel or CSV file. Check the file first, then upload.">
        <button className="btn-outline" onClick={() => openFile('/leads/import/template', { download: true, filename: 'leads-template.csv' }).catch((e) => setErr(e.message))}>
          Download template
        </button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold text-neutral-950">1. Choose the file</h2>
            <p className="mt-1 text-sm text-slate-500">
              .xlsx or .csv, up to 5,000 leads. The first row must be the column headings. Each lead needs a name and a phone number or email.
              Headings such as <i>Full Name, Mobile No, Email ID, City, Course, Company, Remarks</i> are recognised automatically.
            </p>
            <label className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${file ? 'border-brand-400 bg-brand-50' : 'border-slate-300 hover:border-brand-400'}`}>
              <input type="file" className="sr-only" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); setResult(null); setErr(''); }} />
              {file ? (
                <><span className="font-semibold text-neutral-950">{file.name}</span><span className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB · click to choose another file</span></>
              ) : (
                <><span className="font-semibold text-brand-700">Click to choose a file</span><span className="text-xs text-slate-500">Excel (.xlsx) or CSV</span></>
              )}
            </label>
          </div>

          <Alert>{err}</Alert>

          {result && (
            <div className="card border-emerald-300 p-5">
              <h2 className="font-semibold text-emerald-700">{result.created} lead{result.created === 1 ? '' : 's'} added</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {result.assigned.length > 0 && <li>Assigned: {result.assigned.map((a) => `${a.name} (${a.count})`).join(', ')}. Each tele caller got one notification.</li>}
                {result.skippedDuplicates > 0 && <li>{result.skippedDuplicates} skipped because the phone or email was already there.</li>}
                {result.invalid > 0 && <li>{result.invalid} skipped because of missing or wrong details.</li>}
                {result.failed.length > 0 && <li className="text-red-600">{result.failed.length} could not be saved (rows {result.failed.map((f) => f.row).join(', ')}).</li>}
              </ul>
              <div className="mt-4 flex gap-2">
                <Link href="/portal/leads?status=NEW" className="btn-primary btn-sm">See new leads</Link>
                <Link href="/portal/leads?view=board" className="btn-outline btn-sm">Open the board</Link>
              </div>
            </div>
          )}

          {preview && (
            <div className="card p-5">
              <h2 className="font-semibold text-neutral-950">3. Check and upload</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Box label="Rows found" value={preview.total} />
                <Box label="Will be added" value={ready} tone="text-emerald-600" />
                <Box label={opts.skipDuplicates ? 'Duplicates (skipped)' : 'Duplicates (added)'} value={preview.duplicates} tone="text-amber-600" />
                <Box label="With errors (skipped)" value={preview.invalid} tone={preview.invalid ? 'text-red-600' : 'text-slate-400'} />
              </div>
              <p className="mt-4 text-xs text-slate-500">
                Columns used: {preview.matched.map((m) => FIELD_LABEL[m] || m).join(', ')}.
                {preview.ignored.length > 0 && <> Ignored: {preview.ignored.join(', ')}.</>}
              </p>

              {preview.problems.length > 0 && (
                <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="table">
                    <thead><tr><th>Row</th><th>Name</th><th>Phone / email</th><th>Problem</th></tr></thead>
                    <tbody>
                      {preview.problems.map((p) => (
                        <tr key={p.row}>
                          <td className="text-xs">{p.row}</td>
                          <td>{p.lead.name || '-'}</td>
                          <td className="text-xs">{p.lead.phone || p.lead.email || '-'}</td>
                          <td className="text-xs">
                            {p.errors.length ? <span className="text-red-600">{p.errors.join(', ')}</span>
                              : p.duplicate.kind === 'existing'
                                ? <span className="text-amber-700">Already a lead: <Link className="underline" href={`/portal/leads/${p.duplicate.leadId}`} target="_blank">{p.duplicate.name}</Link></span>
                                : <span className="text-amber-700">Same as row {p.duplicate.row}</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h3 className="mt-6 text-sm font-semibold text-slate-700">First rows</h3>
              <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                <table className="table">
                  <thead><tr><th>Row</th><th>Name</th><th>Phone</th><th>Email</th><th>City</th><th>Type</th><th>Interest</th><th>Source</th></tr></thead>
                  <tbody>
                    {preview.sample.slice(0, 10).map((r) => (
                      <tr key={r.row} className={r.errors.length ? 'bg-red-50' : r.duplicate ? 'bg-amber-50' : ''}>
                        <td className="text-xs">{r.row}</td><td>{r.lead.name}</td><td className="text-xs">{r.lead.phone}</td><td className="text-xs">{r.lead.email}</td>
                        <td className="text-xs">{r.lead.city}</td><td className="text-xs">{titleCase(r.lead.enquiryType)}</td>
                        <td className="max-w-40 truncate text-xs">{r.lead.courseInterest}</td><td className="text-xs">{titleCase(r.lead.source)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex justify-end">
                <button className="btn-primary" disabled={!ready || busy} onClick={run}>
                  {busy === 'import' ? 'Uploading…' : `Upload ${ready} lead${ready === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="card h-fit min-w-0 space-y-4 p-5">
          <h2 className="font-semibold text-neutral-950">2. Options</h2>
          <Field label="Source (when the file has no Source column)">
            <select className="input" value={opts.source} onChange={set('source')}>
              {SOURCES.map((s) => <option key={s} value={s}>{s === 'IMPORT' ? 'Bulk upload' : titleCase(s)}</option>)}
            </select>
          </Field>
          <Field label="Type (when the file has no Type column)">
            <select className="input" value={opts.enquiryType} onChange={set('enquiryType')}>
              <option value="INDIVIDUAL">Individual</option><option value="COLLEGE">College</option><option value="COMPANY">Company</option>
            </select>
          </Field>
          <Field label="Campaign (optional)">
            <input className="input" value={opts.campaign} onChange={set('campaign')} placeholder="e.g. Education fair Dec 2026" />
          </Field>
          <Field label="Assign to">
            <select className="input" value={opts.assign} onChange={set('assign')}>
              <option value="auto">Share between tele callers (fewest open leads first)</option>
              <option value="none">Leave unassigned</option>
              {tcs?.map((u) => <option key={u.id} value={u.id}>All to {u.name}</option>)}
            </select>
          </Field>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" className="mt-0.5" checked={opts.skipDuplicates} onChange={set('skipDuplicates')} />
            Skip leads whose phone or email is already in the system or appears twice in the file
          </label>
          <button className="btn-dark w-full" disabled={!file || busy} onClick={check}>
            {busy === 'check' ? 'Checking…' : 'Check file'}
          </button>
        </div>
      </div>
    </>
  );
}

function Box({ label, value, tone = 'text-neutral-950' }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

export default withUser(ImportLeads);
