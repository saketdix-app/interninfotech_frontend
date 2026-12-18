'use client';
// A list card for phones that reveals an action when swiped: right for one action, left for another.
// Tapping still opens the record. Desktop users never see this (lists show as tables there).
import { useSwipe } from '@/lib/gestures';
import { Icon } from './icons';

export default function SwipeCard({ right, left, onOpen, children }) {
  const { dx, handlers } = useSwipe({ onRight: right?.run, onLeft: left?.run });
  const act = dx > 0 ? right : dx < 0 ? left : null;
  const ready = Math.abs(dx) >= 80;
  return (
    <li className="relative overflow-hidden rounded-xl">
      {act && (
        <div className={`absolute inset-0 flex items-center px-5 text-sm font-semibold text-white ${act.color} ${dx > 0 ? 'justify-start' : 'justify-end'}`} aria-hidden="true">
          <span className={`flex items-center gap-2 transition ${ready ? 'scale-110' : 'opacity-80'}`}><Icon name={act.icon} size={18} />{act.label}</span>
        </div>
      )}
      <div {...handlers} role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === 'Enter' && onOpen()}
        style={{ transform: `translateX(${dx}px)`, transition: dx ? 'none' : 'transform .2s cubic-bezier(.2,.8,.2,1)' }}
        className="relative card touch-pan-y p-4 active:bg-slate-50">
        {children}
      </div>
    </li>
  );
}

// wa.me needs digits with the country code; numbers saved without one are Indian.
export const waLink = (phone) => {
  const d = String(phone || '').replace(/\D/g, '');
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};
