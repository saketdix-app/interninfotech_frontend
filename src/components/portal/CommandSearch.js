'use client';
// Ctrl+K / Cmd+K: jump to any student, lead, batch, receipt or page.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, inr, titleCase } from '@/lib/api';
import { Icon } from './icons';

export default function CommandSearch({ open, onClose, pages }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(0);
  const input = useRef(null);

  useEffect(() => { if (open) { setQ(''); setRes(null); setAt(0); setTimeout(() => input.current?.focus(), 10); } }, [open]);
  useEffect(() => {
    if (!open || q.trim().length < 2) { setRes(null); return undefined; }
    setBusy(true);
    const t = setTimeout(async () => {
      try { setRes(await api(`/admin/search?q=${encodeURIComponent(q.trim())}`)); } catch { setRes(null); }
      setBusy(false); setAt(0);
    }, 180);
    return () => clearTimeout(t);
  }, [q, open]);

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const pageHits = pages.filter((p) => !term || p.label.toLowerCase().includes(term)).slice(0, term ? 4 : 8)
      .map((p) => ({ group: 'Pages', key: `p${p.href}`, icon: p.icon, title: p.label, sub: 'Go to page', href: p.href }));
    if (!res) return pageHits;
    return [
      ...res.students.map((s) => ({ group: 'Students', key: `s${s.id}`, icon: 'students', title: s.name, sub: [s.enrollmentNo, s.email, s.phone].filter(Boolean).join(' · '), href: `/portal/students/${s.id}` })),
      ...res.leads.map((l) => ({ group: 'Leads', key: `l${l.id}`, icon: 'leads', title: l.name, sub: `${l.phone || ''} · ${titleCase(l.status)}`, href: `/portal/leads/${l.id}` })),
      ...res.batches.map((b) => ({ group: 'Batches', key: `b${b.id}`, icon: 'batches', title: b.name, sub: `${b.students} students${b.isActive ? '' : ' · closed'}`, href: `/portal/batches/${b.id}` })),
      ...res.receipts.map((r) => ({ group: 'Receipts', key: `r${r.id}`, icon: 'receipt', title: r.receiptNumber, sub: `${inr(r.amount)} · ${r.student || ''}`, href: `/portal/students/${r.studentId}` })),
      ...pageHits,
    ];
  }, [res, pages, q]);

  if (!open) return null;
  const go = (it) => { onClose(); router.push(it.href); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, items.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && items[at]) go(items[at]);
    if (e.key === 'Escape') onClose();
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-900/50 p-4 pt-[12vh]" onMouseDown={onClose}>
      <div className="anim-pop w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4">
          <Icon name="search" className="text-slate-400" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            className="h-14 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
            placeholder="Search students, leads, batches, receipt numbers…" aria-label="Search" />
          {busy && <span className="text-xs text-slate-400">Searching…</span>}
          <kbd className="rounded border border-slate-200 px-1.5 text-[10px] text-slate-400">Esc</kbd>
        </div>
        <ul className="max-h-[55vh] overflow-y-auto py-2" role="listbox">
          {items.map((it, i) => {
            const head = i === 0 || items[i - 1].group !== it.group ? it.group : null;
            return (
              <li key={it.key}>
                {head && <div className="px-4 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">{head}</div>}
                <button type="button" role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onClick={() => go(it)}
                  className={`flex w-full items-center gap-3 px-4 py-2 text-left ${i === at ? 'bg-brand-50' : ''}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${i === at ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-500'}`}><Icon name={it.icon} size={16} /></span>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-900">{it.title}</span><span className="block truncate text-xs text-slate-500">{it.sub}</span></span>
                  {i === at && <span className="ml-auto text-xs text-brand-700">↵</span>}
                </button>
              </li>
            );
          })}
          {q.trim().length >= 2 && !busy && res && items.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Nothing found for “{q}”.</li>}
        </ul>
        <div className="flex gap-4 border-t border-slate-200 px-4 py-2 text-[11px] text-slate-400"><span>↑ ↓ to move</span><span>↵ to open</span><span>Ctrl K to open from anywhere</span></div>
      </div>
    </div>
  );
}
