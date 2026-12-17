'use client';
// Table helpers: click-to-sort columns, saved filters and CSV export of what is shown.
import { useEffect, useMemo, useState } from 'react';
import { csvDownload } from '@/lib/csv';

export function useSort(rows, initial = { key: null, dir: 'asc' }, getters = {}) {
  const [sort, setSort] = useState(initial);
  const sorted = useMemo(() => {
    if (!rows || !sort.key) return rows || [];
    const get = getters[sort.key] || ((r) => r[sort.key]);
    const out = [...rows].sort((a, b) => {
      const x = get(a); const y = get(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      if (typeof x === 'number' && typeof y === 'number') return x - y;
      return String(x).localeCompare(String(y), 'en', { numeric: true, sensitivity: 'base' });
    });
    return sort.dir === 'desc' ? out.reverse() : out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sort.key, sort.dir]);
  const toggle = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  return { sorted, sort, toggle };
}

export function SortTh({ label, k, sort, onSort, className = '' }) {
  const active = sort.key === k;
  return (
    <th className={className} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="group inline-flex items-center gap-1 uppercase hover:text-brand-700" onClick={() => onSort(k)}>
        {label}
        <span className={`text-[10px] ${active ? 'text-brand-600' : 'text-slate-300 group-hover:text-slate-400'}`}>{active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
      </button>
    </th>
  );
}

// Named filter sets kept in this browser, per list.
export function useSavedFilters(listKey) {
  const storeKey = `iit-filters-${listKey}`;
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem(storeKey) || '[]')); } catch { setSaved([]); }
  }, [storeKey]);
  const write = (next) => { setSaved(next); localStorage.setItem(storeKey, JSON.stringify(next)); };
  return {
    saved,
    save: (name, filters) => write([...saved.filter((f) => f.name !== name), { name, filters }]),
    remove: (name) => write(saved.filter((f) => f.name !== name)),
  };
}

export function SavedFilters({ listKey, current, onApply, isEmpty }) {
  const { saved, save, remove } = useSavedFilters(listKey);
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {saved.map((f) => (
        <span key={f.name} className="inline-flex items-center overflow-hidden rounded-full border border-brand-200 bg-brand-50 text-brand-800">
          <button type="button" className="px-3 py-1 hover:bg-brand-100" onClick={() => onApply(f.filters)}>★ {f.name}</button>
          <button type="button" className="px-2 py-1 text-brand-400 hover:bg-brand-100 hover:text-red-600" aria-label={`Delete saved filter ${f.name}`} onClick={() => remove(f.name)}>×</button>
        </span>
      ))}
      {!isEmpty && (
        <button type="button" className="rounded-full border border-dashed border-slate-300 px-3 py-1 text-slate-500 hover:border-brand-400 hover:text-brand-700"
          onClick={() => { const name = prompt('Name this filter (for example "Overdue this month")'); if (name?.trim()) save(name.trim(), current); }}>
          + Save this filter
        </button>
      )}
    </div>
  );
}

export function exportCsv(filename, columns, rows) {
  csvDownload(filename, [columns.map((c) => c[0]), ...rows.map((r) => columns.map((c) => c[1](r)))]);
}
