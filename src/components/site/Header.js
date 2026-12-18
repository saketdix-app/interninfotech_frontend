'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { t } from '@/lib/i18n';

const NAV = [
  { href: '/courses', label: t('nav.courses') },
  { href: '/corporate-training', label: t('nav.companies') },
  { href: '/college-programs', label: t('nav.colleges') },
  { href: '/contact?type=INDIVIDUAL', label: t('nav.individuals') },
  { href: '/contact', label: t('nav.contact') },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const active = (href) => path === href.split('?')[0] || (href !== '/contact' && path.startsWith(href.split('?')[0]));
  return (
    <header className="sticky top-0 z-40 bg-neutral-950">
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center gap-2 px-6 sm:px-10 lg:h-24">
        <Link href="/" aria-label="INTERNINFOTECH home" className="mr-auto shrink-0">
          <Image src="/logo-on-dark.png" alt="INTERNINFOTECH" width={477} height={75} priority className="h-8 w-auto sm:h-9 lg:h-10" />
        </Link>
        <nav className="hidden items-center gap-1 xl:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`px-3 py-2 text-[17px] font-medium transition ${active(n.href) ? 'text-brand-500' : 'text-white hover:text-brand-400'}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/contact" className="btn-primary ml-3 hidden px-5 py-3 text-base sm:inline-flex">{t('nav.enquire')}</Link>
        <Link href="/login" aria-label="Student & staff login" title="Student & staff login"
          className="ml-2 flex h-12 w-12 items-center justify-center rounded-full bg-white text-neutral-950 transition hover:bg-brand-100 lg:h-14 lg:w-14">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-4.4 0-8 2.2-8 5v1.5c0 .3.2.5.5.5h15c.3 0 .5-.2.5-.5V19c0-2.8-3.6-5-8-5z" /></svg>
        </Link>
        <button className="ml-1 flex h-12 w-12 items-center justify-center rounded-full text-white transition active:scale-95 active:bg-white/10 xl:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
        </button>
      </div>
      {open && (
        <div id="site-menu" className="anim-fade border-t border-white/10 bg-neutral-950 pt-6 xl:hidden">
          <div className="flex flex-col px-6 pb-5">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`border-b border-white/5 py-3.5 text-lg ${active(n.href) ? 'text-brand-400' : 'text-white'}`}>{n.label}</Link>
            ))}
            <Link href="/contact" onClick={() => setOpen(false)} className="btn-primary mt-3 py-3">{t('nav.enquire')}</Link>
          </div>
        </div>
      )}
    </header>
  );
}
