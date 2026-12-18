'use client';
import { useState } from 'react';
import { useApi, PageHeader, Loading, Alert, Empty, StatusBadge, withUser } from '@/components/portal/ui';
import { fmtWhen } from '@/components/portal/exam';

const MODES = { IN_PERSON: 'In person', ONLINE: 'Online', PHONE: 'Phone call' };
const LABEL = { SCHEDULED: 'Scheduled', SELECTED: 'Selected', REJECTED: 'Not selected', CANCELLED: 'Cancelled' };
const isLink = (s) => /^https?:\/\//i.test(s || '');

function MyInterviewsPage() {
  const { data, error, loading } = useApi('/my-interviews');
  const [now] = useState(() => Date.now());
  const upcoming = (data || []).filter((i) => i.status === 'SCHEDULED' && new Date(i.scheduledAt).getTime() >= now).reverse();
  const past = (data || []).filter((i) => !upcoming.includes(i));
  return (
    <>
      <PageHeader title="My interviews" subtitle="Interviews our placement team has arranged for you, and their results. You also get these by email and WhatsApp." />
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !data?.length ? (
        <Empty>No interviews yet. Once you finish your batch and earn your certificate, our placement team will schedule interviews for you here.</Empty>
      ) : (
        <div className="space-y-8">
          {upcoming.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Coming up</h2>
              <div className="grid gap-4 md:grid-cols-2">{upcoming.map((i) => <Card key={i.id} i={i} />)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Past and results</h2>
              <div className="grid gap-4 md:grid-cols-2">{past.map((i) => <Card key={i.id} i={i} />)}</div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function Card({ i }) {
  const tone = i.status === 'SELECTED' ? 'ring-2 ring-emerald-300' : '';
  return (
    <div className={`card p-5 ${tone}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-neutral-950">{i.company}</h3>
          <p className="text-sm text-slate-500">{i.jobRole}</p>
        </div>
        {i.status === 'SCHEDULED' ? <StatusBadge status="SCHEDULED" /> : <span className={`badge ${i.status === 'SELECTED' ? 'bg-emerald-100 text-emerald-700' : i.status === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-600'}`}>{LABEL[i.status]}</span>}
      </div>
      <dl className="mt-3 space-y-1 text-sm text-slate-600">
        <div><dt className="inline font-medium text-neutral-950">When: </dt><dd className="inline">{fmtWhen(i.scheduledAt)}</dd></div>
        <div>
          <dt className="inline font-medium text-neutral-950">{MODES[i.mode]}{i.location ? ': ' : ''}</dt>
          {i.location && <dd className="inline break-all">{isLink(i.location) ? <a href={i.location} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">{i.location}</a> : i.location}</dd>}
        </div>
        {i.notes && <p className="text-slate-500">{i.notes}</p>}
      </dl>
      {i.status === 'SELECTED' && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">Congratulations, you are selected!{i.resultNote ? ` ${i.resultNote}` : ''}</p>}
      {i.status !== 'SELECTED' && i.resultNote && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{i.resultNote}</p>}
    </div>
  );
}

export default withUser(MyInterviewsPage);
