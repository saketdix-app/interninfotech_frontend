'use client';
// Small touch-gesture hooks (no library): swipe, pull-to-refresh and drag-to-close.
// All of them only react to touch, so mouse and keyboard users get the normal UI.
import { useEffect, useRef, useState } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const vibrate = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

// Horizontal swipe on one element. Returns { dx, handlers }: spread handlers on the element and use dx to move it.
export function useSwipe({ onLeft, onRight, threshold = 80, max = 120 } = {}) {
  const start = useRef(null);
  const [dx, setDx] = useState(0);
  const handlers = {
    onTouchStart: (e) => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY, lock: null }; },
    onTouchMove: (e) => {
      const s = start.current; if (!s) return;
      const t = e.touches[0]; const mx = t.clientX - s.x; const my = t.clientY - s.y;
      if (s.lock === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) s.lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (s.lock !== 'x') return;
      if ((mx > 0 && !onRight) || (mx < 0 && !onLeft)) return;
      setDx(Math.max(-max, Math.min(max, mx)));
    },
    onTouchEnd: () => {
      const d = dx; start.current = null; setDx(0);
      if (d >= threshold && onRight) { vibrate(); onRight(); }
      else if (d <= -threshold && onLeft) { vibrate(); onLeft(); }
    },
  };
  return { dx, handlers, swiping: dx !== 0 };
}

// Pull down at the top of the page to refresh. Returns the pull distance (0..1 progress) and whether it is refreshing.
export function usePullToRefresh(onRefresh, { enabled = true, distance = 72 } = {}) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const st = useRef({ y: null, pull: 0 });
  useEffect(() => {
    if (!enabled) return;
    const down = (e) => {
      const inside = e.target.closest?.('[role="dialog"],[data-no-pull],input,textarea,select');
      st.current.y = !inside && window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const move = (e) => {
      if (st.current.y === null || refreshing) return;
      const d = e.touches[0].clientY - st.current.y;
      if (d <= 0 || window.scrollY > 0) { st.current.pull = 0; setPull(0); return; }
      const p = Math.min(distance * 1.4, d * 0.5); // resistance
      st.current.pull = p; setPull(p);
    };
    const up = async () => {
      const p = st.current.pull; st.current = { y: null, pull: 0 };
      if (p >= distance && !refreshing) {
        vibrate(); setRefreshing(true); setPull(distance * 0.75);
        try { await onRefresh(); } finally { setTimeout(() => { setRefreshing(false); setPull(0); }, reduced() ? 0 : 350); }
      } else setPull(0);
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    return () => { window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up); };
  }, [enabled, distance, onRefresh, refreshing]);
  return { pull, progress: Math.min(1, pull / distance), refreshing };
}

// Drag a bottom sheet down to close it. Spread `handlers` on the sheet's handle/header; translate the sheet by `dy`.
export function useDragToClose(onClose, threshold = 110) {
  const y0 = useRef(null);
  const [dy, setDy] = useState(0);
  return {
    dy,
    handlers: {
      onTouchStart: (e) => { y0.current = e.touches[0].clientY; },
      onTouchMove: (e) => { if (y0.current !== null) setDy(Math.max(0, e.touches[0].clientY - y0.current)); },
      onTouchEnd: () => { const d = dy; y0.current = null; setDy(0); if (d > threshold) onClose(); },
    },
  };
}
