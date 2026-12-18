import Link from 'next/link';
import { SITE } from '@/lib/site';

const WA = 'M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2 0-5.4 4.4-9.8 9.8-9.8 2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8M20.3 3.7C18.1 1.5 15.1.2 12 .2 5.5.2.2 5.5.2 12c0 2.1.5 4.1 1.6 5.9L.1 24l6.3-1.6c1.7.9 3.7 1.4 5.6 1.4 6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.5-8.3';

// Phones: a sticky bar with WhatsApp, Call and Enquire, one thumb away. Larger screens: the round WhatsApp button.
export default function ContactBar() {
  return (
    <>
      <nav aria-label="Contact us" className="pb-safe fixed inset-x-0 bottom-0 z-50 grid grid-cols-3 gap-2 border-t border-neutral-200 bg-white/95 px-3 pt-2 backdrop-blur md:hidden">
        <a href={SITE.whatsapp} target="_blank" rel="noreferrer" className="btn flex-col gap-0.5 py-1.5 text-xs text-emerald-700 active:bg-emerald-50">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={WA} /></svg>WhatsApp
        </a>
        <a href={SITE.phoneHref} className="btn flex-col gap-0.5 py-1.5 text-xs text-neutral-950 active:bg-neutral-100">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z" /></svg>Call
        </a>
        <Link href="/contact" className="btn-primary flex-col gap-0.5 py-1.5 text-xs">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h16v12H4z" /><path d="M4 7l8 6 8-6" /></svg>Enquire
        </Link>
      </nav>
      <a href={SITE.whatsapp} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
        className="fixed right-5 bottom-5 z-50 hidden h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg transition hover:scale-105 active:scale-95 md:flex">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={WA} /></svg>
      </a>
    </>
  );
}
