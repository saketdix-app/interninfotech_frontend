'use client';
import { useState } from 'react';
import { fmtDate } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Empty, withUser } from '@/components/portal/ui';
import ContentItem from '@/components/portal/ContentItem';

const FILTERS = [['', 'All'], ['VIDEO', 'Videos'], ['AUDIO', 'Audio'], ['IMAGE', 'Images'], ['FILE', 'Documents'], ['LINK', 'Links'], ['NOTE', 'Notes']];

function LearnPage() {
  const { data, error, loading } = useApi('/content/my');
  const [active, setActive] = useState(null);
  const [err, setErr] = useState('');
  const [type, setType] = useState('');
  if (loading && !data) return <Loading />;
  const batches = data || [];
  const current = batches.find((b) => b.id === active) || batches[0];

  return (
    <>
      <PageHeader title="My learning" subtitle="Material your faculty has shared with your batches." />
      <Alert>{error || err}</Alert>
      {!batches.length ? <Empty>You are not in a batch yet. Your counsellor or faculty will add you soon.</Empty> : (
        <>
          {batches.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {batches.map((b) => (
                <button key={b.id} onClick={() => setActive(b.id)}
                  className={`btn btn-sm ${current.id === b.id ? 'bg-neutral-950 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}>{b.name}</button>
              ))}
            </div>
          )}
          <div className="card mb-5 p-5">
            <h2 className="text-lg font-bold text-neutral-950">{current.name}</h2>
            <p className="text-sm text-slate-500">{current.course} · Faculty: {current.faculty || '-'} · {current.timing || ''}</p>
          </div>
          <div className="mb-4 flex flex-wrap gap-1">
            {FILTERS.filter(([v]) => !v || current.contents.some((c) => c.type === v)).map(([v, l]) => (
              <button key={l} onClick={() => setType(v)} className={`rounded-full px-3 py-1 text-sm font-medium ${type === v ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>{l}</button>
            ))}
          </div>
          {!current.contents.length ? <Empty>No material shared with this batch yet.</Empty> : (
            <ul className="card divide-y divide-slate-100">
              {current.contents.filter((c) => !type || c.type === type).map((c) => (
                <ContentItem key={c.id} c={c} onError={setErr} meta={`${c.uploadedBy?.name || ''} · ${fmtDate(c.createdAt)}`} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

export default withUser(LearnPage);
