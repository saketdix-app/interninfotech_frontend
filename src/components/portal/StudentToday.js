'use client';
// Student home ("Today"): what to do next first, then courses, then shortcuts.
import Link from 'next/link';
import { inr, fmtDate } from '@/lib/api';
import { fmtWhen } from './exam';
import { useApi, CountUp } from './ui';
import { Icon } from './icons';

function greeting() {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const SHORTCUTS = [
  { href: '/portal/learn', icon: 'learn', label: 'Study material' },
  { href: '/portal/my-exams', icon: 'exam', label: 'My exams' },
  { href: '/portal/my-interviews', icon: 'briefcase', label: 'Interviews' },
  { href: '/portal/fees', icon: 'receipt', label: 'Fees & receipts' },
];

export default function StudentToday({ s, user }) {
  const { data: exams } = useApi('/my-exams');
  const { data: fees } = useApi('/me/fees');

  const nextExam = (exams || []).filter((e) => !e.attempt?.submittedAt && ['open', 'upcoming'].includes(e.phase))
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))[0];
  const dues = (fees || []).flatMap((e) => (e.installments || []).filter((i) => i.status !== 'PAID').map((i) => ({ ...i, course: e.course?.title })))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const nextDue = dues[0];
  const overdue = dues.filter((i) => i.status === 'OVERDUE');
  const classes = (s.courses || []).flatMap((c) => c.batches.map((b) => ({ ...b, course: c.title })));
  const first = (user.name || '').split(' ')[0];

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{greeting()}</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950">{first}</h1>
        </div>
        {s.enrollmentNo && <p className="text-right text-xs text-slate-500">Enrollment no.<span className="block font-mono text-sm font-bold text-brand-700">{s.enrollmentNo}</span></p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Classes */}
        <div className="rounded-xl bg-neutral-950 p-5 text-white lg:col-span-2">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-brand-300 uppercase"><Icon name="calendar" size={14} />Your classes</p>
          {classes.length ? (
            <ul className="mt-3 divide-y divide-white/10">
              {classes.map((b) => (
                <li key={`${b.course}-${b.name}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                  <span><span className="block font-display text-lg font-bold">{b.course}</span><span className="text-sm text-neutral-400">{b.name}</span></span>
                  {b.timing && <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm"><Icon name="clock" size={14} />{b.timing}</span>}
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-neutral-400">Your batch will be assigned soon. We will notify you.</p>}
        </div>

        {/* Fees */}
        <Link href="/portal/fees" className={`card card-hover flex flex-col p-5 ${overdue.length ? 'border-red-200 bg-red-50' : nextDue ? 'border-amber-200 bg-amber-50' : ''}`}>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{overdue.length ? 'Fee overdue' : nextDue ? 'Next fee due' : 'Fees'}</p>
          {nextDue ? (
            <>
              <p className={`mt-2 font-display text-3xl font-extrabold ${overdue.length ? 'text-red-700' : 'text-amber-700'}`}><CountUp value={inr(nextDue.outstanding ?? nextDue.amount)} /></p>
              <p className="mt-1 text-sm text-slate-600">{overdue.length ? 'was due' : 'due'} {fmtDate(nextDue.dueDate)}{nextDue.course ? ` · ${nextDue.course}` : ''}</p>
            </>
          ) : s.feeBalance > 0 ? (
            <><p className="mt-2 font-display text-3xl font-extrabold text-amber-700"><CountUp value={inr(s.feeBalance)} /></p><p className="mt-1 text-sm text-slate-600">balance to pay</p></>
          ) : (
            <p className="mt-2 flex items-center gap-2 font-display text-2xl font-extrabold text-emerald-700"><Icon name="check" size={22} />All paid</p>
          )}
          <span className="mt-auto pt-4 text-sm font-semibold text-brand-700">View plan & receipts →</span>
        </Link>
      </div>

      {(nextExam || s.upcomingInterviews > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {nextExam && (
            <Link href={`/portal/my-exams${nextExam.phase === 'open' ? `/${nextExam.id}` : ''}`} className={`card card-hover flex min-w-0 items-center gap-4 p-4 ${nextExam.phase === 'open' ? 'border-emerald-300 bg-emerald-50' : ''}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-800"><Icon name="exam" size={20} /></span>
              <span className="min-w-0"><span className="block truncate font-semibold text-neutral-950">{nextExam.title}</span>
                <span className="text-sm text-slate-600">{nextExam.phase === 'open' ? 'Open now. Tap to start.' : `Starts ${fmtWhen(nextExam.startAt)}`}</span></span>
            </Link>
          )}
          {s.upcomingInterviews > 0 && (
            <Link href="/portal/my-interviews" className="card card-hover flex min-w-0 items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800"><Icon name="briefcase" size={20} /></span>
              <span><span className="block font-semibold text-neutral-950">{s.upcomingInterviews} interview{s.upcomingInterviews > 1 ? 's' : ''} coming up</span><span className="text-sm text-slate-600">See the company, date and how to prepare.</span></span>
            </Link>
          )}
        </div>
      )}

      {s.courses?.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-bold text-neutral-950">My courses</h2>
          {/* Phones: swipe sideways through courses. */}
          <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
            {s.courses.map((c) => {
              const total = c.paid + c.balance;
              const pct = total ? Math.round((c.paid / total) * 100) : 100;
              return (
                <li key={c.id} className="card w-[82%] shrink-0 snap-start p-5 sm:w-auto">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-neutral-950">{c.title}</h3>
                    <span className={`badge shrink-0 ${c.balance > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{c.balance > 0 ? `${inr(c.balance)} due` : 'Fees paid'}</span>
                  </div>
                  <div className="mt-4 flex justify-between text-xs text-slate-500"><span>Fees paid</span><span className="tabular-nums">{pct}%</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="anim-growx h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
                  <ul className="mt-4 space-y-1 text-sm text-slate-600">
                    {c.batches.map((b) => <li key={b.name}>Batch <span className="font-medium text-neutral-950">{b.name}</span>{b.timing ? ` · ${b.timing}` : ''}</li>)}
                    {!c.batches.length && <li className="text-slate-400">Your batch will be assigned soon.</li>}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SHORTCUTS.map((x) => (
          <Link key={x.href} href={x.href} className="card card-hover flex flex-col items-start gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Icon name={x.icon} size={20} /></span>
            <span className="text-sm font-semibold text-neutral-950">{x.label}</span>
            {x.href === '/portal/learn' && <span className="-mt-2 text-xs text-slate-500">{s.contents} item{s.contents === 1 ? '' : 's'}</span>}
          </Link>
        ))}
      </div>
    </section>
  );
}
