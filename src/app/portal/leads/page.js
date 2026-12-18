'use client';
import PhoneInput from '@/components/PhoneInput';
import SwipeCard, { waLink } from '@/components/portal/SwipeCard';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, fmtDateTime, titleCase, isoDateTime } from '@/lib/api';
import { SortTh, SavedFilters, exportCsv } from '@/lib/table';
import { toast } from '@/lib/toast';
import { LeadPanel } from '@/components/portal/QuickPanels';
import { useAuth, hasRole } from '@/lib/auth';
import LeadBoard from '@/components/portal/LeadBoard';
import { useApi, PageHeader, Loading, Alert, Empty, Modal, Field, StatusBadge, withUser } from '@/components/portal/ui';

const STATUSES = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'NOT_INTERESTED', 'READY_FOR_COUNSELLING', 'COUNSELLING', 'ENROLLED', 'LOST'];
const SOURCES = ['WEBSITE', 'LINKEDIN', 'META', 'WHATSAPP', 'MANUAL', 'REFERRAL', 'WALK_IN', 'IMPORT', 'OTHER'];

function LeadsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ q: '', status: '', source: '', enquiryType: '', due: '' });
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState('list');
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [picked, setPicked] = useState([]);
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('due') === '1') setFilters((f) => ({ ...f, due: '1' }));
    if (p.get('status')) setFilters((f) => ({ ...f, status: p.get('status') }));
    if (p.get('source')) setFilters((f) => ({ ...f, source: p.get('source') }));
    if (p.get('add') === '1') setAdding(true);
    const saved = p.get('view') || localStorage.getItem('leadsView');
    if (saved === 'board' || saved === 'list') setView(saved);
  }, []);
  const pickView = (v) => { setView(v); localStorage.setItem('leadsView', v); };

  const qs = new URLSearchParams(Object.entries({ ...filters, page, sort: sort.key, dir: sort.key && sort.dir }).filter(([, v]) => v)).toString();
  const onSort = (k) => { setPage(1); setSort((x) => (x.key === k ? { key: k, dir: x.dir === 'asc' ? 'desc' : 'asc' } : { key: k, dir: 'asc' })); };
  const COLS = [['Name', (l) => l.name], ['Phone', (l) => l.phone], ['Email', (l) => l.email], ['City', (l) => l.city], ['Type', (l) => titleCase(l.enquiryType)], ['Company / college', (l) => l.organization],
    ['Source', (l) => titleCase(l.source)], ['Course interest', (l) => l.courseInterest], ['Status', (l) => titleCase(l.status)], ['Tele caller', (l) => l.telecaller?.name], ['Counsellor', (l) => l.counsellor?.name],
    ['Next follow-up', (l) => isoDateTime(l.nextFollowUpAt)], ['Added', (l) => isoDateTime(l.createdAt)]];
  async function exportAll() {
    try {
      const all = await api(`/leads?${new URLSearchParams(Object.entries({ ...filters, sort: sort.key, dir: sort.key && sort.dir, pageSize: 1000 }).filter(([, v]) => v))}`);
      exportCsv('leads.csv', COLS, all.items);
      toast(`Exported ${all.items.length} lead${all.items.length === 1 ? '' : 's'}${all.total > all.items.length ? ` (first 1,000 of ${all.total})` : ''}`);
    } catch (e) { toast(e.message, 'error'); }
  }
  async function bulk(label, fn) {
    let ok = 0; const errs = [];
    for (const id of picked) { try { await fn(id); ok += 1; } catch (e) { errs.push(e.message); } }
    toast(`${label}: ${ok} lead${ok === 1 ? '' : 's'} updated${errs.length ? `, ${errs.length} failed (${errs[0]})` : ''}`, errs.length && !ok ? 'error' : 'success');
    setPicked([]); reload();
  }
  const { data, error, loading, reload } = useApi(`/leads?${qs}`);
  const { data: stats } = useApi('/leads/stats', data);
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };
  const rowsShown = data?.items || [];
  const allShown = rowsShown.length > 0 && rowsShown.every((l) => picked.includes(l.id));
  const togglePick = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

  const statusChoices = STATUSES;
  const seesAll = hasRole(user, 'ADMIN', 'SALES', 'MARKETING');
  const isAdmin = hasRole(user, 'ADMIN');

  return (
    <>
      <PageHeader title={seesAll ? 'Leads' : 'My leads'}
        subtitle={seesAll ? 'All leads from the website, LinkedIn, Meta, WhatsApp, bulk uploads and manual entry.' : 'Leads assigned to you. Move them along the pipeline, hand them to a counsellor, or enroll them.'}>
        <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-slate-200" role="tablist">
          {[['list', 'List'], ['board', 'Board']].map(([v, l]) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => pickView(v)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${view === v ? 'bg-neutral-950 text-white' : 'text-slate-600 hover:text-neutral-950'}`}>{l}</button>
          ))}
        </div>
        {isAdmin && <Link href="/portal/leads/import" className="btn-outline">Upload leads</Link>}
        <button className="btn-primary" onClick={() => setAdding(true)}>+ Add lead</button>
      </PageHeader>

      {stats && view === 'list' && (
        <div className="mb-5 flex flex-wrap gap-2">
          <button onClick={() => setFilters({ ...filters, status: '' })} className={`badge px-3 py-1.5 ${!filters.status ? 'bg-neutral-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>
            All {Object.values(stats.byStatus).reduce((a, b) => a + b, 0)}
          </button>
          {statusChoices.map((s) => (
            <button key={s} onClick={() => { setPage(1); setFilters({ ...filters, status: s }); }}
              className={`badge px-3 py-1.5 ${filters.status === s ? 'bg-neutral-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>
              {titleCase(s)} {stats.byStatus[s] || 0}
            </button>
          ))}
          {stats.dueFollowUps > 0 && (
            <button onClick={() => setFilters({ ...filters, due: filters.due ? '' : '1' })} className={`badge px-3 py-1.5 ${filters.due ? 'bg-red-600 text-white' : 'bg-red-50 text-red-700'}`}>
              Follow-ups due {stats.dueFollowUps}
            </button>
          )}
        </div>
      )}

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-4">
        <input className="input" placeholder="Search name, phone, email, company" value={filters.q} onChange={set('q')} />
        <select className="input" value={filters.source} onChange={set('source')}>
          <option value="">All sources</option>
          {SOURCES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </select>
        <select className="input" value={filters.enquiryType} onChange={set('enquiryType')}>
          <option value="">Individual, college & company</option>
          <option value="INDIVIDUAL">Individual</option>
          <option value="COLLEGE">College</option>
          <option value="COMPANY">Company</option>
        </select>
        <button className="btn-outline" onClick={() => { setPage(1); setFilters({ q: '', status: '', source: '', enquiryType: '', due: '' }); }}>Clear filters</button>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-4">
          <SavedFilters listKey="leads" current={filters} isEmpty={!Object.values(filters).some(Boolean)} onApply={(f) => { setPage(1); setFilters({ q: '', status: '', source: '', enquiryType: '', due: '', ...f }); }} />
          {view === 'list' && <button className="btn-ghost btn-sm" onClick={exportAll}>⇩ Export CSV</button>}
        </div>
      </div>
      {picked.length > 0 && view === 'list' && (
        <div className="anim-pop sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-3 rounded-md bg-neutral-950 px-4 py-3 text-sm text-white shadow-lg">
          <span className="font-semibold">{picked.length} selected</span>
          <select className="rounded-md border-0 bg-white/10 px-2 py-1.5 text-sm text-white" value="" onChange={(e) => e.target.value && bulk(`Moved to ${titleCase(e.target.value)}`, (id) => api(`/leads/${id}`, { method: 'PATCH', body: { status: e.target.value } }))}>
            <option value="" className="text-neutral-950">Move to stage…</option>
            {STATUSES.map((st) => <option key={st} value={st} className="text-neutral-950">{titleCase(st)}</option>)}
          </select>
          {isAdmin && <BulkAssign onPick={(tcId) => bulk('Assigned', (id) => api(`/leads/${id}/assign`, { method: 'POST', body: tcId === 'auto' ? { auto: 'TELECALLER' } : { telecallerId: Number(tcId) } }))} />}
          <button className="btn btn-sm bg-white text-neutral-950 hover:bg-slate-100" onClick={() => { exportCsv('leads-selected.csv', COLS, rowsShown.filter((l) => picked.includes(l.id))); toast(`Exported ${picked.length} leads`); }}>Export selected</button>
          <button className="ml-auto text-neutral-300 hover:text-white" onClick={() => setPicked([])}>Clear selection</button>
        </div>
      )}

      {view === 'board' ? <LeadBoard filters={filters} /> : <>
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : data?.items.length === 0 ? <Empty>No leads match these filters.</Empty> : data && (
        <>
        {/* Phones: swipeable cards. Swipe right to call, left to WhatsApp, tap to open. */}
        <p className="mb-2 text-xs text-slate-500 md:hidden">Swipe a lead right to call, left to WhatsApp. Tap to open.</p>
        <ul className="space-y-2.5 md:hidden">
          {data.items.map((l) => (
            <SwipeCard key={l.id} onOpen={() => setPanel(l.id)}
              right={l.phone ? { label: 'Call', icon: 'phone', color: 'bg-brand-700', run: () => { window.location.href = `tel:${l.phone.replace(/\s/g, '')}`; } } : null}
              left={l.phone ? { label: 'WhatsApp', icon: 'whatsapp', color: 'bg-emerald-600', run: () => window.open(waLink(l.phone), '_blank', 'noopener') } : null}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-neutral-950">{l.name}</p>
                  <p className="truncate text-xs text-slate-500">{l.phone || l.email}{l.courseInterest ? ` · ${l.courseInterest}` : ''}</p>
                </div>
                <StatusBadge status={l.status} />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{titleCase(l.source)} · {l.telecaller?.name || <span className="text-amber-600">Unassigned</span>}</span>
                {l.nextFollowUpAt && <span className={new Date(l.nextFollowUpAt) < new Date() ? 'font-semibold text-red-600' : ''}>{fmtDateTime(l.nextFollowUpAt)}</span>}
              </div>
            </SwipeCard>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between text-sm text-slate-500 md:hidden">
          <span>{data.total} leads</span>
          <div className="flex gap-2">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <button className="btn-outline btn-sm" disabled={page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
        <div className="card hidden overflow-x-auto md:block">
          <table className="table">
            <thead><tr>
              <th className="w-8"><input type="checkbox" aria-label="Select all on this page" checked={allShown} onChange={() => setPicked(allShown ? picked.filter((id) => !rowsShown.some((l) => l.id === id)) : [...new Set([...picked, ...rowsShown.map((l) => l.id)])])} /></th>
              <SortTh label="Lead" k="name" sort={sort} onSort={onSort} /><SortTh label="Type" k="enquiryType" sort={sort} onSort={onSort} /><SortTh label="Source" k="source" sort={sort} onSort={onSort} />
              <SortTh label="Interest" k="courseInterest" sort={sort} onSort={onSort} /><SortTh label="Status" k="status" sort={sort} onSort={onSort} /><th>Assigned</th>
              <SortTh label="Next follow-up" k="nextFollowUpAt" sort={sort} onSort={onSort} />
            </tr></thead>
            <tbody>
              {data.items.map((l) => (
                <tr key={l.id} className={`cursor-pointer ${picked.includes(l.id) ? 'bg-brand-50' : 'hover:bg-slate-50'}`} onClick={(e) => { if (!e.target.closest('a,button,input,select')) setPanel(l.id); }}>
                  <td><input type="checkbox" aria-label={`Select ${l.name}`} checked={picked.includes(l.id)} onChange={() => togglePick(l.id)} /></td>
                  <td>
                    <button type="button" onClick={() => setPanel(l.id)} className="text-left font-semibold text-neutral-950 hover:text-brand-700">{l.name}</button>
                    <div className="text-xs text-slate-500">{l.phone || l.email}</div>
                  </td>
                  <td>{titleCase(l.enquiryType)}{l.organization && <div className="text-xs text-slate-500">{l.organization}</div>}</td>
                  <td>{titleCase(l.source)}</td>
                  <td className="max-w-40 truncate">{l.courseInterest || '-'}</td>
                  <td><StatusBadge status={l.status} /></td>
                  <td className="text-xs">
                    <div>TC: {l.telecaller?.name || <span className="text-amber-600">Unassigned</span>}</div>
                    {l.counsellor && <div>C: {l.counsellor.name}</div>}
                  </td>
                  <td className={`text-xs ${l.nextFollowUpAt && new Date(l.nextFollowUpAt) < new Date() ? 'font-semibold text-red-600' : ''}`}>{fmtDateTime(l.nextFollowUpAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-500">
            <span>{data.total} leads</span>
            <div className="flex gap-2">
              <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn-outline btn-sm" disabled={page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
        </>
      )}
      </>}
      <LeadPanel id={panel} onClose={() => setPanel(null)} onChanged={reload} />
      <AddLead open={adding} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />
    </>
  );
}

function BulkAssign({ onPick }) {
  const { data: tcs } = useApi('/users/directory?role=TELECALLER');
  return (
    <select className="rounded-md border-0 bg-white/10 px-2 py-1.5 text-sm text-white" value="" onChange={(e) => e.target.value && onPick(e.target.value)}>
      <option value="" className="text-neutral-950">Assign to tele caller…</option>
      <option value="auto" className="text-neutral-950">Share out automatically</option>
      {(tcs || []).map((t) => <option key={t.id} value={t.id} className="text-neutral-950">{t.name}</option>)}
    </select>
  );
}

function AddLead({ open, onClose, onSaved }) {
  const blank = { name: '', phone: '', email: '', city: '', source: 'MANUAL', enquiryType: 'INDIVIDUAL', organization: '', courseInterest: '', message: '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function save(e) {
    e.preventDefault();
    try {
      const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
      await api('/leads', { method: 'POST', body });
      setF(blank); setErr(''); onSaved();
    } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open={open} onClose={onClose} title="Add a lead">
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
        <Field label="Phone"><PhoneInput value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Email"><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="City"><input className="input" value={f.city} onChange={set('city')} /></Field>
        <Field label="Source">
          <select className="input" value={f.source} onChange={set('source')}>{SOURCES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
        </Field>
        <Field label="Enquiry type">
          <select className="input" value={f.enquiryType} onChange={set('enquiryType')}>
            <option value="INDIVIDUAL">Individual</option><option value="COLLEGE">College</option><option value="COMPANY">Company</option>
          </select>
        </Field>
        {f.enquiryType !== 'INDIVIDUAL' && <Field label="College / company" className="sm:col-span-2"><input className="input" value={f.organization} onChange={set('organization')} /></Field>}
        <Field label="Interested in" className="sm:col-span-2"><input className="input" value={f.courseInterest} onChange={set('courseInterest')} /></Field>
        <Field label="Notes" className="sm:col-span-2"><textarea className="input" rows={2} value={f.message} onChange={set('message')} /></Field>
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save lead</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(LeadsPage);
