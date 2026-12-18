import { Loading as Rows } from '@/components/portal/ui';

// Shown instantly while a portal page loads.
export default function Loading() {
  return (
    <div aria-busy="true">
      <div className="mb-6 space-y-2"><div className="skeleton h-8 w-48" /><div className="skeleton h-4 w-32" /></div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-lg" />)}</div>
      <Rows />
    </div>
  );
}
