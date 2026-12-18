import Link from 'next/link';
import GoogleRating from './GoogleRating';
import { HIGHLIGHTS, ALBUMS, QUOTES, SOCIAL } from '@/lib/proof';
import { SITE } from '@/lib/site';
import SocialIcon from './SocialIcon';

const fmt = (d) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: SITE.timeZone });

// Proof section: real highlights from our Instagram, social follow cards and certificate verification.
export default function TrustBand() {
  return (
    <section className="bg-neutral-950 py-20 text-white" aria-labelledby="proof-title">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wider text-brand-400 uppercase">Life at INTERNINFOTECH</p>
            <h2 id="proof-title" className="mt-2 text-4xl font-extrabold tracking-tight text-balance">Real classrooms, real workshops, real placements</h2>
            <p className="mt-3 text-neutral-400">Straight from our Instagram and Google reviews. Open any card to see the original.</p>
            <GoogleRating tone="dark" className="mt-5" />
          </div>
          <Link href="/verify" className="btn border border-white/25 px-5 py-3 text-white hover:bg-white hover:text-neutral-950">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" /><path d="M9 12l2 2 4-4" /></svg>
            Verify a certificate
          </Link>
        </div>

        <h3 className="mt-12 text-sm font-semibold tracking-wider text-brand-400 uppercase">From our Instagram</h3>
        <ul className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4">
          {[...HIGHLIGHTS].sort((a, b) => b.date.localeCompare(a.date)).map((h) => (
            <li key={h.href} className="w-[78%] shrink-0 snap-start md:w-auto">
              <a href={h.href} target="_blank" rel="noreferrer" className="group flex h-full flex-col rounded-xl bg-white/[.06] p-6 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-white/[.09] hover:ring-brand-400/60">
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full bg-brand-500/15 px-2.5 py-1 font-semibold text-brand-300">{h.tag}</span>
                  <time dateTime={h.date} className="text-neutral-500">{fmt(h.date)}</time>
                </div>
                <h3 className="mt-5 text-lg leading-snug font-bold">{h.title}</h3>
                <p className="mt-2 flex-1 text-sm text-neutral-400">{h.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-neutral-300 group-hover:text-white">
                  <SocialIcon name="instagram" size={16} /> View post <span aria-hidden="true" className="transition group-hover:translate-x-0.5">→</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-2 text-sm">
          <span className="mr-1 text-neutral-500">More on Instagram:</span>
          {ALBUMS.map((a) => (
            <a key={a} href={SITE.social.instagram} target="_blank" rel="noreferrer" className="rounded-full px-3 py-1.5 text-neutral-300 ring-1 ring-white/15 transition hover:bg-white hover:text-neutral-950">{a}</a>
          ))}
        </div>

        {QUOTES.length > 0 && (
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {QUOTES.map((q) => (
              <figure key={q.name} className="rounded-xl bg-white/[.06] p-6 ring-1 ring-white/10">
                <blockquote className="text-neutral-200">“{q.quote}”</blockquote>
                <figcaption className="mt-4 text-sm"><b className="text-white">{q.name}</b><span className="text-neutral-500"> · {q.role}</span></figcaption>
              </figure>
            ))}
          </div>
        )}

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {SOCIAL.map((s) => (
            <a key={s.key} href={s.href} target="_blank" rel="noreferrer" className="group flex min-w-0 items-center gap-4 rounded-xl p-5 ring-1 ring-white/10 transition hover:bg-white/[.06]">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${s.key === 'instagram' ? 'bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#515bd4]' : 'bg-[#0a66c2]'}`}><SocialIcon name={s.key} size={24} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Follow us on {s.label} <span className="font-normal text-neutral-500">{s.handle}</span></span>
                <span className="block text-sm text-neutral-400">{s.text}</span>
              </span>
              <span aria-hidden="true" className="text-neutral-500 transition group-hover:translate-x-0.5 group-hover:text-white">→</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
