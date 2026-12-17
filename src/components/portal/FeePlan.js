'use client';
// Fee plan picker used when enrolling: lump sum, or a down payment plus monthly installments
// paid between the 1st and the 10th. The server builds the same due dates from these fields.
import { inr } from '@/lib/api';

const DUE_DAY = 10;

export function nextMonth() {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const defaultPlan = () => ({ feePlan: 'INSTALLMENTS', downPayment: '', installmentCount: '6', firstMonth: nextMonth(), lumpSumDue: '' });

export function previewPlan(net, p) {
  net = Number(net) || 0;
  if (net <= 0) return [];
  if (p.feePlan === 'LUMP_SUM') return [{ amount: net, label: p.lumpSumDue ? `due ${fmt(new Date(`${p.lumpSumDue}T12:00`))}` : 'due today' }];
  const down = Number(p.downPayment || 0);
  const n = Math.max(1, Math.min(24, Number(p.installmentCount) || 1));
  if (down >= net) return [];
  const [y, m] = (p.firstMonth || nextMonth()).split('-').map(Number);
  const rest = net - down; const each = Math.floor(rest / n);
  const rows = down > 0 ? [{ amount: down, label: 'down payment, today' }] : [];
  for (let k = 0; k < n; k += 1) rows.push({ amount: k === n - 1 ? Math.round((rest - each * (n - 1)) * 100) / 100 : each, label: `by ${fmt(new Date(y, m - 1 + k, DUE_DAY))}` });
  return rows;
}

function fmt(d) { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }

export function planBody(p) {
  return p.feePlan === 'LUMP_SUM'
    ? { feePlan: 'LUMP_SUM', lumpSumDue: p.lumpSumDue || null }
    : { feePlan: 'INSTALLMENTS', downPayment: Number(p.downPayment || 0), installmentCount: Number(p.installmentCount), firstMonth: p.firstMonth };
}

export function planSummary(e) {
  if (e.feePlan === 'LUMP_SUM') return 'Lump sum';
  if (e.feePlan === 'INSTALLMENTS') return `${Number(e.downPayment) > 0 ? `${inr(e.downPayment)} down payment + ` : ''}${e.installmentCount} monthly installments (1st–${DUE_DAY}th)`;
  return null;
}

export default function FeePlanFields({ value: p, onChange, net }) {
  const set = (k) => (e) => onChange({ ...p, [k]: e.target.value });
  const rows = previewPlan(net, p);
  const months = rows.filter((r) => r.label.startsWith('by'));
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="mb-2 flex flex-wrap gap-4 text-sm">
        <span className="font-semibold text-neutral-950">Fee plan</span>
        <label className="flex items-center gap-1.5"><input type="radio" checked={p.feePlan === 'LUMP_SUM'} onChange={() => onChange({ ...p, feePlan: 'LUMP_SUM' })} /> Lump sum</label>
        <label className="flex items-center gap-1.5"><input type="radio" checked={p.feePlan === 'INSTALLMENTS'} onChange={() => onChange({ ...p, feePlan: 'INSTALLMENTS' })} /> Down payment + monthly installments</label>
      </div>
      {p.feePlan === 'LUMP_SUM' ? (
        <label className="block text-xs text-slate-500">Pay by (leave empty for today)
          <input className="input mt-1 max-w-48" type="date" value={p.lumpSumDue} onChange={set('lumpSumDue')} />
        </label>
      ) : (
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-xs text-slate-500">Down payment (₹)<input className="input mt-1" type="number" min="0" placeholder="0" value={p.downPayment} onChange={set('downPayment')} /></label>
          <label className="text-xs text-slate-500">Monthly installments
            <select className="input mt-1" value={p.installmentCount} onChange={set('installmentCount')}>
              {[1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 18, 24].map((n) => <option key={n} value={n}>{n} month{n > 1 ? 's' : ''}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500">First installment month<input className="input mt-1" type="month" value={p.firstMonth} onChange={set('firstMonth')} /></label>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-600">
        {!rows.length ? (Number(net) > 0 ? <span className="text-red-600">The down payment must be less than the net fee.</span> : 'Enter the fee to see the plan.')
          : p.feePlan === 'LUMP_SUM' ? <>One payment of <b>{inr(rows[0].amount)}</b>, {rows[0].label}.</>
            : <>{rows[0].label.startsWith('down') && <><b>{inr(rows[0].amount)}</b> now, then </>}<b>{months.length} × {inr(months[0].amount)}</b>{months.length > 1 && months[months.length - 1].amount !== months[0].amount ? ` (last ${inr(months[months.length - 1].amount)})` : ''}, paid between the 1st and {DUE_DAY}th of each month, {months[0].label.slice(3)} to {months[months.length - 1].label.slice(3)}. Unpaid installments get a weekly reminder after the {DUE_DAY}th.</>}
      </p>
    </div>
  );
}
