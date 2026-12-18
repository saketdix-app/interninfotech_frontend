'use client';
// Small pop-up messages: toast('Saved'), toast('Could not save', 'error'),
// or with an action: toast('Lead moved to Contacted', 'success', { label: 'Undo', onClick: () => ... }).
import { useEffect, useState } from 'react';

export function toast(text, tone = 'success', action) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('iit-toast', { detail: { text, tone, action } }));
}

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    let n = 0;
    const on = (e) => {
      const id = ++n;
      setItems((x) => [...x.slice(-3), { id, ...e.detail }]);
      // Toasts with an action stay longer so there is time to press it.
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), e.detail.action ? 7000 : 4000);
    };
    window.addEventListener('iit-toast', on);
    return () => window.removeEventListener('iit-toast', on);
  }, []);
  const dismiss = (id) => setItems((x) => x.filter((t) => t.id !== id));
  const tone = { success: 'bg-[#047857]', error: 'bg-[#b91c1c]', info: 'bg-[#0b0f14]' };
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`anim-pop pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-xl ${tone[t.tone] || tone.info}`}>
          <span aria-hidden="true">{t.tone === 'error' ? '!' : '✓'}</span><span className="flex-1">{t.text}</span>
          {t.action && (
            <button type="button" className="-my-1 rounded-md px-2 py-1 font-semibold underline-offset-2 hover:bg-white/15 hover:underline"
              onClick={() => { dismiss(t.id); t.action.onClick(); }}>{t.action.label}</button>
          )}
        </div>
      ))}
    </div>
  );
}
