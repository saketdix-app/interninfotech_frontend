'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useApi, PageHeader, Loading, Alert, Empty, withUser } from '@/components/portal/ui';
import { ExamForm, PhaseBadge, fmtWhen } from '@/components/portal/exam';

function ExamsPage() {
  const router = useRouter();
  const { data, error, loading } = useApi('/exams');
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState('all');
  const list = (data || []).filter((e) => tab === 'all' || (tab === 'open' ? ['upcoming', 'live', 'ending'].includes(e.phase) : tab === 'draft' ? e.phase === 'draft' : ['finished', 'closed'].includes(e.phase)));

  return (
    <>
      <PageHeader title="Exams" subtitle="Create online exams, upload question sets, assign them to batches or students and see results.">
        <button className="btn-primary" onClick={() => setAdding(true)}>+ New exam</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        {[['all', 'All'], ['open', 'Scheduled & open'], ['draft', 'Drafts'], ['done', 'Finished']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`badge px-3 py-1.5 ${tab === k ? 'bg-neutral-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>
        ))}
      </div>
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !list.length ? <Empty>No exams here yet. Create one with “+ New exam”.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Exam</th><th>Status</th><th>Starts</th><th>Time</th><th>Pass</th><th>Sets</th><th>Submitted</th><th>Certificates</th></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td>
                    <Link href={`/portal/exams/${e.id}`} className="font-semibold text-neutral-950 hover:text-brand-700">{e.title}</Link>
                    <div className="text-xs text-slate-500">{e.course?.title || 'No course'} · by {e.createdBy?.name || '-'}</div>
                  </td>
                  <td><PhaseBadge phase={e.phase} /></td>
                  <td className="text-xs whitespace-nowrap">{fmtWhen(e.startAt)}</td>
                  <td className="text-sm">{e.durationMinutes} min</td>
                  <td className="text-sm">{e.passPercent}%</td>
                  <td className="text-sm">{e._count.sets}</td>
                  <td className="text-sm">{e.submitted}</td>
                  <td className="text-sm">{e._count.certificates}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && <ExamForm onClose={() => setAdding(false)} onSaved={(x) => router.push(`/portal/exams/${x.id}`)} />}
    </>
  );
}

export default withUser(ExamsPage);
