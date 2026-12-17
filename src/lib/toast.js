'use client';
// Small pop-up messages in the corner: toast('Saved'), toast('Could not save', 'error').
import { useEffect, useState } from 'react';

export function toast(text, tone = 'success') {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('iit-toast', { detail: { text, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    let n = 0;
    const on = (e) => {
      const id = ++n;
      setItems((x) => [...x.slice(-3), { id, ...e.detail }]);
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4000);
    };
    window.addEventListener('iit-toast', on);
    return () => window.removeEventListener('iit-toast', on);
  }, []);
  const tone = { success: 'bg-[#047857]', error: 'bg-[#b91c1c]', info: 'bg-[#0b0f14]' };
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`anim-pop pointer-events-auto flex max-w-sm items-start gap-2 rounded-lg px-4 py-3 text-sm text-white shadow-xl ${tone[t.tone] || tone.info}`}>
          <span aria-hidden="true">{t.tone === 'error' ? '!' : '✓'}</span><span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
