'use client';
import { Icon } from '@/components/portal/icons';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useDragToClose } from '@/lib/gestures';

// Every mounted useApi registers its loader here, so pull-to-refresh can reload the whole screen.
const LOADERS = new Set();
export const refreshAll = () => Promise.all([...LOADERS].map((f) => f(true)));

// Load data from the API with loading/error state and a reload function.
// `key` forces a reload when it changes (e.g. after another list refreshes).
export function useApi(path, key) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  // silent = refresh in place, keeping what is on screen instead of showing skeletons.
  const load = useCallback(async (silent) => {
    if (!path) return;
    if (silent !== true) setLoading(true);
    try {
      setData(await api(path));
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { LOADERS.add(load); return () => { LOADERS.delete(load); }; }, [load]);
  return { data, error, loading, reload: load, setData };
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

// Animates the number inside a value ("₹1,15,000", "23") from 0 on first show. Off for reduced motion.
export function CountUp({ value, ms = 700 }) {
  const text = String(value ?? '');
  const m = text.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, '')) : null;
  const [shown, setShown] = useState(target === null ? text : null);
  useEffect(() => {
    if (target === null || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || target < 10) { setShown(text); return; }
    let raf; const t0 = performance.now();
    const fmt = (n) => (m[2].includes(',') ? Math.round(n).toLocaleString('en-IN') : String(Math.round(n)));
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms); const e = 1 - (1 - k) ** 3;
      setShown(k < 1 ? `${m[1]}${fmt(target * e)}${m[3]}` : text);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return <span className="tabular-nums">{shown ?? `${m?.[1] || ''}0${m?.[3] || ''}`}</span>;
}

export function Stat({ label, value, tone = 'brand', hint }) {
  const tones = { brand: 'text-brand-700', navy: 'text-neutral-950', green: 'text-emerald-600', amber: 'text-amber-600', red: 'text-red-600' };
  return (
    <div className="card p-5">
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className={`mt-2 font-display text-2xl font-extrabold ${tones[tone]}`}><CountUp value={value} /></p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function Alert({ children, tone = 'error' }) {
  if (!children) return null;
  const c = tone === 'error' ? 'bg-red-50 text-red-700' : tone === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800';
  return <div className={`rounded-lg px-4 py-3 text-sm ${c}`}>{children}</div>;
}

// Shimmering placeholder rows while a page loads.
export function Loading({ rows = 5 }) {
  return (
    <div className="card space-y-3 p-5" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-5 w-1/3" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <div className="skeleton h-9 w-9 rounded-full" />
          <div className="flex-1 space-y-2"><div className="skeleton h-3" style={{ width: `${70 - i * 7}%` }} /><div className="skeleton h-3 w-1/4" /></div>
        </div>
      ))}
    </div>
  );
}

export function Empty({ children, action }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center text-sm text-slate-500">
      <svg className="mx-auto mb-3 text-brand-300" width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
        <rect x="8" y="10" width="56" height="40" rx="6" fill="currentColor" opacity=".18" />
        <rect x="14" y="4" width="44" height="40" rx="6" fill="currentColor" opacity=".35" />
        <rect x="20" y="14" width="24" height="4" rx="2" fill="currentColor" />
        <rect x="20" y="22" width="32" height="4" rx="2" fill="currentColor" opacity=".7" />
        <rect x="20" y="30" width="18" height="4" rx="2" fill="currentColor" opacity=".5" />
      </svg>
      {children}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

// Grab bar shown on phones; drag it (or the header) down to close the sheet.
function SheetHandle() {
  return <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true"><span className="h-1.5 w-10 rounded-full bg-slate-300" /></div>;
}

// Record panel. Desktop: slides in from the right. Phone: a bottom sheet you can drag down to close.
export function SlideOver({ open, onClose, title, subtitle, children, footer }) {
  useEscape(open, onClose);
  const { dy, handlers } = useDragToClose(onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
      <div className="anim-fade absolute inset-0 bg-slate-900/40" onMouseDown={onClose} />
      <div style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}
        className="anim-sheet sm:anim-slide absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-2xl bg-white shadow-2xl transition-transform sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-full sm:max-w-xl sm:rounded-none">
        <div {...handlers} className="touch-none sm:touch-auto"><SheetHandle />
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 pt-2 pb-4 sm:px-6 sm:pt-4">
            <div className="min-w-0"><h2 className="truncate text-lg font-bold text-neutral-950">{title}</h2>{subtitle && <div className="mt-0.5 text-xs text-slate-500">{subtitle}</div>}</div>
            <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close panel"><Icon name="close" size={16} /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="pb-safe border-t border-slate-200 px-5 pt-3 sm:px-6 sm:pb-3">{footer}</div>}
      </div>
    </div>
  );
}

// Dialog. Desktop: centred card. Phone: a bottom sheet you can drag down to close.
export function Modal({ open, onClose, title, children, wide }) {
  useEscape(open, onClose);
  const { dy, handlers } = useDragToClose(onClose);
  if (!open) return null;
  return (
    <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:overflow-y-auto sm:p-4" onMouseDown={onClose}>
      <div style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}
        className={`anim-sheet sm:anim-pop flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-neutral-200 bg-(--surface) shadow-(--shadow-pop) transition-transform sm:max-h-none sm:rounded-xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
        onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div {...handlers} className="touch-none sm:touch-auto"><SheetHandle />
          <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:px-6 sm:pt-6">
            <h2 className="text-lg font-bold text-neutral-950">{title}</h2>
            <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
          </div>
        </div>
        <div className="pb-safe overflow-y-auto overscroll-contain px-5 sm:px-6 sm:pb-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

const STATUS_TONE = {
  NEW: 'bg-sky-100 text-sky-700', CONTACTED: 'bg-indigo-100 text-indigo-700', FOLLOW_UP: 'bg-amber-100 text-amber-700',
  NOT_INTERESTED: 'bg-slate-200 text-slate-600', READY_FOR_COUNSELLING: 'bg-violet-100 text-violet-700',
  COUNSELLING: 'bg-fuchsia-100 text-fuchsia-700', ENROLLED: 'bg-emerald-100 text-emerald-700', LOST: 'bg-red-100 text-red-700',
  PAID: 'bg-emerald-100 text-emerald-700', PENDING: 'bg-amber-100 text-amber-700', FAILED: 'bg-red-100 text-red-700', REFUNDED: 'bg-slate-200 text-slate-600',
  ACTIVE: 'bg-emerald-100 text-emerald-700', DISABLED: 'bg-red-100 text-red-700', COMPLETED: 'bg-sky-100 text-sky-700', DROPPED: 'bg-slate-200 text-slate-600',
  SCHEDULED: 'bg-indigo-100 text-indigo-700', SELECTED: 'bg-emerald-100 text-emerald-700', REJECTED: 'bg-red-100 text-red-700', CANCELLED: 'bg-slate-200 text-slate-600',
};

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_TONE[status] || 'bg-slate-100 text-slate-700'}`}>{String(status).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>;
}

// Pages render only once the signed-in user is known (the layout always renders its children).
export function withUser(Page) {
  function Guarded(props) {
    const { user } = useAuth();
    if (!user) return <Loading />;
    return <Page {...props} />;
  }
  Guarded.displayName = `withUser(${Page.name})`;
  return Guarded;
}
