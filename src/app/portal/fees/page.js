'use client';
import { useState } from 'react';
import { inr, fmtDate, openFile, titleCase } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Empty, StatusBadge, withUser } from '@/components/portal/ui';

function MyFees() {
  const { data, error, loading } = useApi('/me/fees');
  const [err, setErr] = useState('');
  if (loading && !data) return <Loading />;
  return (
    <>
      <PageHeader title="Fees & receipts" subtitle="Your fee summary and every receipt, available any time." />
      <Alert>{error || err}</Alert>
      {!data?.length ? <Empty>No fee records yet.</Empty> : data.map((e) => (
        <section key={e.id} className="card mb-6">
          <div className="grid gap-4 border-b border-slate-100 p-5 sm:grid-cols-4">
            <div className="sm:col-span-1"><p className="text-xs text-slate-500">Course</p><p className="font-semibold text-neutral-950">{e.course.title}</p><p className="text-xs text-slate-500">{e.batch?.name}</p></div>
            <div><p className="text-xs text-slate-500">Total fee</p><p className="font-semibold">{inr(e.net)}</p>{Number(e.discount) > 0 && <p className="text-xs text-emerald-600">after {inr(e.discount)} discount</p>}</div>
            <div><p className="text-xs text-slate-500">Paid</p><p className="font-semibold text-emerald-700">{inr(e.paid)}</p></div>
            <div><p className="text-xs text-slate-500">Balance</p><p className={`font-semibold ${e.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{e.balance > 0 ? inr(e.balance) : 'Fully paid'}</p></div>
          </div>
          {e.installments?.length > 0 && (
            <div className="border-b border-slate-100 p-5">
              <h3 className="mb-2 text-sm font-semibold text-neutral-950">Payment schedule</h3>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {e.installments.map((i) => (
                  <li key={i.id} className={`rounded-md border p-3 text-sm ${i.status === 'OVERDUE' ? 'border-red-200 bg-red-50' : i.status === 'PAID' ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200'}`}>
                    <p className="font-semibold">{inr(i.amount)} <span className="font-normal text-slate-500">due {fmtDate(i.dueDate)}</span></p>
                    <p className={`text-xs ${i.status === 'OVERDUE' ? 'text-red-700' : i.status === 'PAID' ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {i.status === 'PAID' ? 'Paid' : i.status === 'OVERDUE' ? `Overdue: ${inr(i.outstanding)} to pay` : i.status === 'PART_PAID' ? `${inr(i.outstanding)} still to pay` : 'Upcoming'}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Date</th><th>Amount</th><th>Mode</th><th>Status</th><th>Receipt</th></tr></thead>
              <tbody>
                {e.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{fmtDate(p.paidAt || p.createdAt)}</td>
                    <td className="font-semibold">{inr(p.amount)}</td>
                    <td className="text-xs">{titleCase(p.mode)}{p.reference && <span className="block text-slate-500">Ref: {p.reference}</span>}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      {p.receipt ? (
                        <div className="flex gap-2">
                          <button className="btn-outline btn-sm" onClick={() => openFile(`/receipts/${p.receipt.id}/pdf`).catch((x) => setErr(x.message))}>View {p.receipt.receiptNumber}</button>
                          <button className="btn-ghost btn-sm" onClick={() => openFile(`/receipts/${p.receipt.id}/pdf?download=1`, { download: true, filename: `${p.receipt.receiptNumber}.pdf` }).catch((x) => setErr(x.message))}>Download</button>
                        </div>
                      ) : <span className="text-xs text-slate-400">{p.status === 'PENDING' ? 'Awaiting verification' : '-'}</span>}
                    </td>
                  </tr>
                ))}
                {!e.payments.length && <tr><td colSpan={5} className="text-center text-sm text-slate-400">No payments yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}

export default withUser(MyFees);
