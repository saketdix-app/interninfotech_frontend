import { SITE } from '@/lib/site';

// "4.9 ★★★★★ 14 Google reviews", linked to the Google Business listing. tone: 'light' (on white) or 'dark'.
export default function GoogleRating({ tone = 'light', className = '' }) {
  const g = SITE.google;
  const dark = tone === 'dark';
  return (
    <a href={g.url} target="_blank" rel="noreferrer" aria-label={`Rated ${g.rating} out of 5 from ${g.reviews} Google reviews. Open on Google Maps.`}
      className={`group inline-flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-sm transition ${dark ? 'bg-white/[.06] ring-1 ring-white/15 hover:bg-white/10' : 'bg-white ring-1 ring-neutral-200 hover:ring-neutral-300'} ${className}`}>
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white ring-1 ring-neutral-200" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 48 48"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2.1 5-4.4 6.6v5.5h7.1c4.2-3.9 6.6-9.6 6.6-16.1z" /><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.6-3.9-12.3-9.1H4.4v5.7C8 41.1 15.4 46 24 46z" /><path fill="#FBBC05" d="M11.7 28.2c-.4-1.3-.7-2.7-.7-4.2s.3-2.9.7-4.2v-5.7H4.4C2.9 17 2 20.4 2 24s.9 7 2.4 9.9l7.3-5.7z" /><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.4 2 8 6.9 4.4 14.1l7.3 5.7c1.7-5.2 6.6-9.1 12.3-9.1z" /></svg>
      </span>
      <span className={`font-bold tabular-nums ${dark ? 'text-white' : 'text-neutral-950'}`}>{g.rating.toFixed(1)}</span>
      <span className="flex text-[#fbbc04]" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z" /></svg>)}
      </span>
      <span className={dark ? 'text-neutral-400 group-hover:text-white' : 'text-neutral-500 group-hover:text-neutral-950'}>{g.reviews} Google reviews</span>
    </a>
  );
}
