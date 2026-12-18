'use client';
// Admin dashboard: KPI cards with trends, clickable charts and a live activity feed.
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { inr, titleCase, fmtDateTime } from '@/lib/api';
import { useApi } from './ui';
import { Icon } from './icons';

const MONTH = (m) => new Date(`${m}-01T12:00:00`).toLocaleDateString('en-IN', { month: 'short' });
const STAGE_ORDER = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'READY_FOR_COUNSELLING', 'COUNSELLING', 'ENROLLED', 'NOT_INTERESTED', 'LOST'];
const short = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(n % 100000 ? 1 : 0)}L` : n >= 1000 ? `₹${Math.round(n / 1000)}k` : `₹${n}`);

export default function Insights({ canLeads, canFees, isAdmin }) {
  const { data, reload } = useApi('/admin/insights');
  useEffect(() => { const t = setInterval(reload, 30000); return () => clearInterval(t); }, [reload]);
  if (!data) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="card h-36 p-5"><div className="skeleton h-3 w-1/2" /><div className="skeleton mt-4 h-8 w-1/3" /><div className="skeleton mt-4 h-3 w-2/3" /></div>)}</div>;
  const { leads, fees } = data;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {canLeads && leads && (
          <Kpi href="/portal/leads?status=NEW" icon="leads" label="New leads today" value={leads.newToday} now={leads.newToday} before={leads.newYesterday} vs="yesterday"
            actions={[['Add a lead', '/portal/leads?add=1'], ['Upload', '/portal/leads/import']]} />
        )}
        {canLeads && leads && (
          <Kpi href="/portal/leads?due=1" icon="bell" label="Follow-ups due" value={leads.followUpsDue} tone={leads.followUpsDue ? 'warn' : 'ok'}
            note={leads.followUpsDue ? 'Calls waiting now' : 'All caught up'} actions={[['Open list', '/portal/leads?due=1'], ['Board', '/portal/leads?view=board']]} />
        )}
        {canFees && fees && (
          <Kpi href="/portal/students?feeStatus=overdue" icon="fees" label="Overdue fees" value={inr(fees.overdueAmount)} tone={fees.overdueAmount ? 'bad' : 'ok'}
            note={fees.overdueStudents ? `${fees.overdueStudents} student${fees.overdueStudents === 1 ? '' : 's'} past the due date` : 'Nobody is overdue'}
            actions={[['See students', '/portal/students?feeStatus=overdue'], ...(fees.pendingPayments ? [[`${fees.pendingPayments} to verify`, '/portal/payments?status=PENDING']] : [])]} />
        )}
        {canFees && fees && (
          <Kpi href="/portal/payments" icon="payments" label="Collected this week" value={inr(fees.collectedWeek)} now={fees.collectedWeek} before={fees.collectedPrevWeek} vs="last week" money
            actions={[['Payments', '/portal/payments'], ['Upload students', '/portal/students/import']]} />
        )}
        {isAdmin && data.upcomingExams && (canLeads && canFees ? null : (
          <Kpi href="/portal/exams" icon="exam" label="Exams in the next 7 days" value={data.upcomingExams.length} actions={[['Open exams', '/portal/exams']]} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {canLeads && leads && <SourceChart rows={leads.bySource} />}
        {canLeads && leads && <StageChart rows={leads.byStage} />}
        {canFees && fees && <FeesChart rows={fees.perMonth} />}
        {canFees && fees && <EnrollChart rows={fees.enrollmentsPerMonth} />}
      </div>

      {isAdmin && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <BatchFill rows={data.batches || []} exams={data.upcomingExams || []} />
          <ActivityFeed rows={data.activity || []} />
        </div>
      )}
    </div>
  );
}

function Kpi({ href, icon, label, value, now, before, vs, money, tone, note, actions = [] }) {
  const router = useRouter();
  const diff = now != null && before != null ? now - before : null;
  const pct = diff != null && before ? Math.round((diff / before) * 100) : null;
  const toneCls = { warn: 'bg-amber-100 text-amber-700', bad: 'bg-red-100 text-red-700', ok: 'bg-emerald-100 text-emerald-700' }[tone] || 'bg-brand-100 text-brand-700';
  return (
    <div role="link" tabIndex={0} onClick={() => router.push(href)} onKeyDown={(e) => e.key === 'Enter' && router.push(href)}
      className="card card-hover group cursor-pointer p-5 focus:ring-2 focus:ring-brand-300 focus:outline-none">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg transition group-hover:scale-110 ${toneCls}`}><Icon name={icon} size={18} /></span>
      </div>
      <p className="mt-1 font-display text-3xl font-extrabold text-neutral-950">{value}</p>
      {diff != null ? (
        <p className="mt-1 flex items-center gap-1 text-xs">
          <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold ${diff > 0 ? 'bg-emerald-100 text-emerald-700' : diff < 0 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
            {diff !== 0 && <Icon name={diff > 0 ? 'arrowUp' : 'arrowDown'} size={12} />}
            {pct != null ? `${Math.abs(pct)}%` : diff === 0 ? 'same' : money ? short(Math.abs(diff)) : Math.abs(diff)}
          </span>
          <span className="text-slate-400">vs {vs} ({money ? inr(before) : before})</span>
        </p>
      ) : <p className="mt-1 text-xs text-slate-400">{note}</p>}
      {actions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {actions.map(([t, h]) => <Link key={t} href={h} onClick={(e) => e.stopPropagation()} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-brand-700 hover:text-white">{t}</Link>)}
        </div>
      )}
    </div>
  );
}

function ChartCard({ title, sub, children, legend }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-semibold text-neutral-950">{title}</h2>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>
        {legend}
      </div>
      {children}
    </section>
  );
}

function HBars({ rows, href, color = 'bg-brand-500' }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key}>
          <Link href={href(r.key)} className="group grid grid-cols-[120px_minmax(0,1fr)_40px] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-slate-50" title={`${titleCase(r.key)}: ${r.count}. Click to see them.`}>
            <span className="truncate text-sm text-slate-600 group-hover:text-brand-700">{titleCase(r.key)}</span>
            <span className="h-6 rounded bg-slate-100"><span className={`anim-growx block h-6 rounded ${r.color || color} transition group-hover:brightness-110`} style={{ width: `${Math.max(3, (r.count / max) * 100)}%` }} /></span>
            <span className="text-right text-sm font-semibold text-neutral-950 tabular-nums">{r.count}</span>
          </Link>
        </li>
      ))}
      {!rows.length && <li className="py-6 text-center text-sm text-slate-400">No leads yet.</li>}
    </ul>
  );
}

function SourceChart({ rows }) {
  return <ChartCard title="Leads by source" sub="Where enquiries come from. Click a bar to open those leads."><HBars rows={rows} href={(k) => `/portal/leads?source=${k}`} /></ChartCard>;
}

function StageChart({ rows }) {
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r.count]));
  // One palette: the open pipeline is a blue ramp (lighter = earlier), won is green, closed is grey.
  const shades = { NEW: 'bg-brand-300', CONTACTED: 'bg-brand-400', FOLLOW_UP: 'bg-brand-500', READY_FOR_COUNSELLING: 'bg-brand-600', COUNSELLING: 'bg-brand-700', ENROLLED: 'bg-emerald-500', LOST: 'bg-slate-400', NOT_INTERESTED: 'bg-slate-400' };
  const ordered = STAGE_ORDER.filter((k) => byKey[k]).map((k) => ({ key: k, count: byKey[k], color: shades[k] || 'bg-brand-500' }));
  const total = rows.reduce((a, r) => a + r.count, 0);
  const won = byKey.ENROLLED || 0;
  return (
    <ChartCard title="Pipeline by stage" sub="Click a stage to open those leads."
      legend={<span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">{total ? Math.round((won / total) * 100) : 0}% enrolled</span>}>
      <HBars rows={ordered} href={(k) => `/portal/leads?status=${k}`} />
    </ChartCard>
  );
}

function Columns({ rows, series, fmt, onClick, height = 170 }) {
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => r[s.key])));
  return (
    <div>
      <div className="flex items-end gap-3" style={{ height }}>
        {rows.map((r) => (
          <button key={r.month} type="button" onClick={() => onClick?.(r)} className="group flex h-full flex-1 flex-col justify-end rounded-md px-1 hover:bg-slate-50"
            title={series.map((s) => `${s.label}: ${fmt(r[s.key])}`).join(' · ')}>
            <span className="mb-1 text-center text-[11px] font-semibold text-slate-500 tabular-nums opacity-0 transition group-hover:opacity-100">{fmt(r[series[0].key])}</span>
            <span className="flex flex-1 items-end justify-center gap-1">
              {series.map((s) => (
                <span key={s.key} className={`anim-grow w-full max-w-7 rounded-t ${s.color} transition group-hover:brightness-110`} style={{ height: `${r[s.key] ? Math.max(3, (r[s.key] / max) * 100) : 0}%` }} />
              ))}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-3 border-t border-slate-200 pt-2">{rows.map((r) => <span key={r.month} className="flex-1 text-center text-xs text-slate-500">{MONTH(r.month)}</span>)}</div>
    </div>
  );
}

function FeesChart({ rows }) {
  const router = useRouter();
  const total = rows.reduce((a, r) => a + r.collected, 0);
  return (
    <ChartCard title="Fees collected vs due" sub={`Last 6 months · ${inr(total)} collected. Click a month for payments.`}
      legend={<div className="flex gap-3 text-xs text-slate-500"><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-brand-500" />Collected</span><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-amber-400" />Due</span></div>}>
      <Columns rows={rows} fmt={short} onClick={() => router.push('/portal/payments')}
        series={[{ key: 'collected', label: 'Collected', color: 'bg-brand-500' }, { key: 'due', label: 'Due', color: 'bg-amber-400' }]} />
    </ChartCard>
  );
}

function EnrollChart({ rows }) {
  const router = useRouter();
  const total = rows.reduce((a, r) => a + r.count, 0);
  return (
    <ChartCard title="Enrollments per month" sub={`Last 6 months · ${total} course enrollments. Click to open students.`}>
      <Columns rows={rows} fmt={(n) => n} onClick={() => router.push('/portal/students')} series={[{ key: 'count', label: 'Enrollments', color: 'bg-brand-500' }]} />
    </ChartCard>
  );
}

function BatchFill({ rows, exams }) {
  const max = Math.max(1, ...rows.map((b) => b.students));
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold text-neutral-950">Active batches</h2><Link href="/portal/batches" className="text-xs font-medium text-brand-700 hover:underline">All batches →</Link></div>
      <ul className="space-y-3">
        {rows.slice(0, 7).map((b) => (
          <li key={b.id}>
            <Link href={`/portal/batches/${b.id}`} className="group block rounded-md p-1 hover:bg-slate-50">
              <div className="flex items-baseline justify-between gap-3 text-sm"><span className="truncate font-medium text-neutral-950 group-hover:text-brand-700">{b.name}</span><span className="shrink-0 text-xs text-slate-500 tabular-nums">{b.students} student{b.students === 1 ? '' : 's'}</span></div>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="anim-growx h-2 rounded-full bg-brand-500" style={{ width: `${Math.max(2, (b.students / max) * 100)}%` }} /></div>
              {b.course && <div className="mt-0.5 text-[11px] text-slate-400">{b.course}</div>}
            </Link>
          </li>
        ))}
        {!rows.length && <li className="py-6 text-center text-sm text-slate-400">No active batches.</li>}
      </ul>
      {exams.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Exams this week</h3>
          {exams.map((e) => <Link key={e.id} href={`/portal/exams/${e.id}`} className="flex justify-between rounded-md px-1 py-1 text-sm hover:bg-slate-50"><span className="text-neutral-950">{e.title}</span><span className="text-xs text-slate-500">{fmtDateTime(e.startAt)}</span></Link>)}
        </div>
      )}
    </section>
  );
}

const ago = (d) => {
  const s = Math.round((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const initials = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '·';
const AVATAR = ['bg-brand-700', 'bg-neutral-950', 'bg-emerald-600', 'bg-amber-500', 'bg-violet-600', 'bg-sky-600'];
const hue = (n = '') => AVATAR[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR.length];
const LINK = { lead: (id) => `/portal/leads/${id}`, student: (id) => `/portal/students/${id}`, batch: (id) => `/portal/batches/${id}`, exam: (id) => `/portal/exams/${id}` };

export function Timeline({ rows, empty = 'Nothing yet.' }) {
  return (
    <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-slate-200">
      {rows.map((a) => {
        const href = a.entityId && LINK[a.entity]?.(a.entityId);
        const body = (
          <>
            <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ring-4 ring-(--surface) ${a.dot || hue(a.userName || a.by || '')}`}>{a.icon ? <Icon name={a.icon} size={14} /> : initials(a.userName || a.by || 'System')}</span>
            <span className="min-w-0 pt-0.5">
              <span className="block text-sm text-slate-700">{a.summary || a.text}</span>
              <span className="text-xs text-slate-400">{[a.userName || a.by, ago(a.createdAt || a.at)].filter(Boolean).join(' · ')}</span>
            </span>
          </>
        );
        return <li key={a.key || a.id}>{href ? <Link href={href} className="flex gap-3 rounded-md hover:bg-slate-50">{body}</Link> : <div className="flex gap-3">{body}</div>}</li>;
      })}
      {!rows.length && <li className="pl-10 text-sm text-slate-400">{empty}</li>}
    </ol>
  );
}

function ActivityFeed({ rows }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-neutral-950"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>Live activity</h2>
        <Link href="/portal/activity" className="text-xs font-medium text-brand-700 hover:underline">Full log →</Link>
      </div>
      <Timeline rows={rows} empty="No activity yet." />
    </section>
  );
}
