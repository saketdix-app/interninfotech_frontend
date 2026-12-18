'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { inr, fmtDate, openFile, titleCase, isoDateTime } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Empty, StatusBadge, withUser } from '@/components/portal/ui';
import { useSort, SortTh, exportCsv } from '@/lib/table';
import { toast } from '@/lib/toast';

function PaymentsPage() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { const p = new URLSearchParams(window.location.search).get('status'); if (p) setStatus(p); }, []);
  const { data: raw, error, loading } = useApi(`/payments${status ? `?status=${status}` : ''}`);
  const term = q.trim().toLowerCase();
  const filtered = (raw || []).filter((p) => !term || [p.student?.name, p.enrollment?.course?.title, p.reference, p.receipt?.receiptNumber].some((x) => x && String(x).toLowerCase().includes(term)));
  const { sorted: data, sort, toggle: onSort } = useSort(raw ? filtered : null, { key: 'date', dir: 'desc' }, {
    date: (p) => new Date(p.paidAt || p.createdAt).getTime(), student: (p) => p.student?.name, course: (p) => p.enrollment?.course?.title, amount: (p) => Number(p.amount),
    mode: (p) => p.mode, receipt: (p) => p.receipt?.receiptNumber, by: (p) => p.recordedBy?.name,
  });
  const COLS = [['Date', (p) => isoDateTime(p.paidAt || p.createdAt, false)], ['Student', (p) => p.student?.name], ['Course', (p) => p.enrollment?.course?.title], ['Amount', (p) => Number(p.amount)],
    ['Mode', (p) => titleCase(p.mode)], ['Reference', (p) => p.reference], ['Status', (p) => titleCase(p.status)], ['Receipt', (p) => p.receipt?.receiptNumber], ['Recorded by', (p) => p.recordedBy?.name]];
  const total = (data || []).filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount), 0);
  return (
    <>
      <PageHeader title="Payments" subtitle="Every payment recorded. Open the student to verify a pending payment or record a new one.">
        <input className="input w-64" placeholder="Search student, course, reference" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-outline" disabled={!data?.length} onClick={() => { exportCsv('payments.csv', COLS, data); toast(`Exported ${data.length} payments`); }}>⇩ Export CSV</button>
        <select className="input w-56" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['PENDING', 'PAID', 'FAILED', 'REFUNDED'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </select>
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : !data?.length ? <Empty>No payments yet.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr>{[['Date', 'date'], ['Student', 'student'], ['Course', 'course'], ['Amount', 'amount'], ['Mode / ref', 'mode'], ['Status', 'status'], ['Receipt', 'receipt'], ['By', 'by']].map(([l, k]) => <SortTh key={k} label={l} k={k} sort={sort} onSort={onSort} />)}</tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="text-xs">{fmtDate(p.paidAt || p.createdAt)}</td>
                  <td><Link href={`/portal/students/${p.student.id}`} className="font-medium text-neutral-950 hover:text-brand-700">{p.student.name}</Link></td>
                  <td className="text-xs">{p.enrollment.course.title}</td>
                  <td className="font-semibold">{inr(p.amount)}</td>
                  <td className="text-xs">{titleCase(p.mode)}<br /><span className="text-slate-500">{p.reference || '-'}</span></td>
                  <td><StatusBadge status={p.status} /></td>
                  <td className="text-xs">{p.receipt ? <button className="text-brand-700 hover:underline" onClick={() => openFile(`/receipts/${p.receipt.id}/pdf`)}>{p.receipt.receiptNumber}</button> : '-'}</td>
                  <td className="text-xs text-slate-500">{p.recordedBy?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-sm text-slate-600">Total paid in this list: <b>{inr(total)}</b></p>
        </div>
      )}
    </>
  );
}

export default withUser(PaymentsPage);
