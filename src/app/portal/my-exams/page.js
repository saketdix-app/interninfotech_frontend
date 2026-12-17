'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApi, PageHeader, Loading, Alert, Empty, withUser } from '@/components/portal/ui';
import { fmtWhen, useNow, countdown, Outcome } from '@/components/portal/exam';

function MyExams() {
  const { data, error, loading, reload } = useApi('/my-exams');
  const now = useNow();
  const [offset, setOffset] = useState(0);
  useEffect(() => { if (data?.[0]?.serverNow) setOffset(new Date(data[0].serverNow).getTime() - Date.now()); }, [data]);
  // Refresh when an exam is due to open, so the Start button appears on its own.
  useEffect(() => {
    const next = (data || []).map((e) => new Date(e.startAt).getTime() - (Date.now() + offset)).filter((ms) => ms > 0 && ms < 3600_000);
    if (!next.length) return;
    const t = setTimeout(reload, Math.min(...next) + 500);
    return () => clearTimeout(t);
  }, [data, offset, reload]);

  const serverNow = now + offset;
  const groups = { open: [], upcoming: [], done: [] };
  for (const e of data || []) {
    if (e.attempt?.submittedAt || ['finished', 'closed'].includes(e.phase) || (e.phase === 'ending' && !e.attempt)) groups.done.push(e);
    else if (e.phase === 'upcoming') groups.upcoming.push(e);
    else groups.open.push(e);
  }

  return (
    <>
      <PageHeader title="My exams" subtitle="Exams given to you or your batch. Start an exam at its scheduled time; the timer begins when you click Start." />
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !data?.length ? <Empty>No exams yet. When an exam is scheduled for you, it will show here and you will be notified.</Empty> : (
        <div className="space-y-8">
          {groups.open.length > 0 && (
            <Group title="Open now">
              {groups.open.map((e) => (
                <Card key={e.id} e={e}>
                  {e.attempt?.inProgress ? (
                    <>
                      <p className="text-sm text-amber-700">In progress · time left {countdown(new Date(e.attempt.deadlineAt).getTime() - serverNow)}</p>
                      <Link href={`/portal/my-exams/${e.id}`} className="btn-primary mt-3 w-full">Continue exam</Link>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-emerald-700">Start before {fmtWhen(e.joinUntil)} ({countdown(new Date(e.joinUntil).getTime() - serverNow)} left to start)</p>
                      <Link href={`/portal/my-exams/${e.id}`} className="btn-primary mt-3 w-full">Start exam</Link>
                    </>
                  )}
                </Card>
              ))}
            </Group>
          )}
          {groups.upcoming.length > 0 && (
            <Group title="Coming up">
              {groups.upcoming.map((e) => (
                <Card key={e.id} e={e}>
                  <p className="text-sm text-slate-600">Starts {fmtWhen(e.startAt)}</p>
                  <p className="mt-1 text-2xl font-bold text-neutral-950 tabular-nums">{countdown(new Date(e.startAt).getTime() - serverNow)}</p>
                  <p className="text-xs text-slate-500">until it opens. You can join up to {Math.round((new Date(e.joinUntil) - new Date(e.startAt)) / 60000)} minutes late.</p>
                </Card>
              ))}
            </Group>
          )}
          {groups.done.length > 0 && (
            <Group title="Completed">
              {groups.done.map((e) => <Card key={e.id} e={e}><Outcome e={e} /></Card>)}
            </Group>
          )}
        </div>
      )}
    </>
  );
}

function Group({ title, children }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

function Card({ e, children }) {
  return (
    <div className="card flex flex-col p-5">
      <h3 className="font-semibold text-neutral-950">{e.title}</h3>
      <p className="mb-3 text-xs text-slate-500">{e.course ? `${e.course} · ` : ''}{e.durationMinutes} minutes · pass mark {e.passPercent}%</p>
      <div className="mt-auto">{children}</div>
    </div>
  );
}

export default withUser(MyExams);
