'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { api, fmtDateTime } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi, PageHeader, Loading, Empty, withUser } from '@/components/portal/ui';

function Notifications() {
  const { setUnread } = useAuth();
  const { data, loading } = useApi('/me/notifications');
  useEffect(() => {
    if (data?.some((n) => !n.read)) api('/me/notifications/read', { method: 'POST' }).then(() => setUnread(0)).catch(() => {});
  }, [data, setUnread]);
  if (loading && !data) return <Loading />;
  return (
    <>
      <PageHeader title="Notifications" />
      {!data?.length ? <Empty>You are all caught up.</Empty> : (
        <ul className="card divide-y divide-slate-100">
          {data.map((n) => (
            <li key={n.id} className={`p-4 ${n.read ? '' : 'bg-brand-50'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-neutral-950">{n.title}</p>
                  <p className="text-sm text-slate-600">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-400">{fmtDateTime(n.createdAt)}</p>
                </div>
                {n.link && <Link href={n.link} className="btn-outline btn-sm shrink-0">Open</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default withUser(Notifications);
