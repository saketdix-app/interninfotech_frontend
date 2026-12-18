import Image from 'next/image';
import { PLACED } from '@/lib/proof';
import { SITE } from '@/lib/site';
import Link from 'next/link';
import GoogleRating from './GoogleRating';

// "Recently placed": our students' placement posters. Add students in src/lib/proof.js.
export default function PlacedStudents() {
  if (!PLACED.length) return null;
  return (
    <section className="border-b border-neutral-100 py-16 sm:py-20" aria-labelledby="placed-title">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-wider text-brand-700 uppercase">Placements</p>
            <h2 id="placed-title" className="mt-2 text-4xl font-extrabold tracking-tight text-neutral-950">Recently placed students</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <GoogleRating />
            <a href={SITE.social.instagram} target="_blank" rel="noreferrer" className="btn-outline">All placements →</a>
          </div>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {PLACED.map((p) => {
            const body = (
              <>
                <div className="relative aspect-[4/5] overflow-hidden bg-neutral-950">
                  <Image src={p.image} alt={`${p.name}, placed as ${p.role} at ${p.company}`} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                    className="object-contain transition duration-500 group-hover:scale-[1.03]" />
                </div>
                <div className="p-3 sm:p-4">
                  <p className="truncate text-sm font-bold text-neutral-950 sm:text-base">{p.name}</p>
                  <p className="truncate text-xs text-slate-500 sm:text-sm">{p.role}</p>
                  <p className="mt-1 truncate text-xs font-semibold text-brand-700 sm:text-sm">{p.company}</p>
                </div>
              </>
            );
            const cls = 'group card flex h-full flex-col overflow-hidden';
            return (
              <li key={p.name}>
                {p.href
                  ? <a href={p.href} target="_blank" rel="noreferrer" className={`${cls} card-hover`}>{body}</a>
                  : <div className={cls}>{body}</div>}
              </li>
            );
          })}
          <li>
            <Link href="/contact"
              className="group flex h-full min-h-64 flex-col justify-between overflow-hidden rounded-lg bg-brand-700 p-4 text-white shadow-sm transition hover:bg-brand-800 sm:p-6">
              <span className="grid size-10 place-items-center rounded-full bg-white/15 text-xl sm:size-12 sm:text-2xl" aria-hidden="true">🎓</span>
              <span>
                <span className="block text-xl leading-tight font-extrabold sm:text-3xl">You will be next</span>
                <span className="mt-2 block text-xs text-white/85 sm:text-sm">Your name could be on our next placement poster. Talk to a counsellor about the right course for you.</span>
              </span>
              <span className="inline-flex w-fit items-center gap-1 rounded-md bg-white px-3 py-2 text-xs font-semibold text-brand-800 sm:text-sm">
                Book free counselling <span className="transition group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
