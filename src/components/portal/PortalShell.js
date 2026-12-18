'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AuthProvider, useAuth, ROLE_LABEL, hasRole, rolesOf } from '@/lib/auth';
import { Toaster } from '@/lib/toast';
import { Icon } from './icons';
import CommandSearch from './CommandSearch';

const MENU = [
  { href: '/portal', icon: 'dashboard', label: 'Dashboard', roles: '*' },
  { href: '/portal/leads', icon: 'leads', label: 'Leads', roles: ['ADMIN', 'TELECALLER', 'COUNSELLOR', 'SALES', 'MARKETING'] },
  { href: '/portal/learn', icon: 'learn', label: 'My learning', roles: ['STUDENT'] },
  { href: '/portal/my-exams', icon: 'exam', label: 'My exams', roles: ['STUDENT'] },
  { href: '/portal/exams', icon: 'exam', label: 'Exams', roles: ['ADMIN', 'EXAM_COORDINATOR'] },
  { href: '/portal/my-interviews', icon: 'briefcase', label: 'My interviews', roles: ['STUDENT'] },
  { href: '/portal/placements', icon: 'briefcase', label: 'Placements', roles: ['ADMIN', 'TPO'] },
  { href: '/portal/batches', icon: 'batches', label: 'Batches', roles: ['ADMIN', 'FACULTY', 'COUNSELLOR', 'ACCOUNTS'] },
  { href: '/portal/content', icon: 'content', label: 'Study material', roles: ['ADMIN', 'FACULTY'] },
  { href: '/portal/students', icon: 'students', label: 'Students', roles: ['ADMIN', 'ACCOUNTS', 'COUNSELLOR', 'FACULTY'] },
  { href: '/portal/messages', icon: 'messages', label: 'Messages', roles: ['ADMIN', 'COUNSELLOR', 'ACCOUNTS', 'FACULTY'] },
  { href: '/portal/payments', icon: 'payments', label: 'Payments', roles: ['ADMIN', 'ACCOUNTS'] },
  { href: '/portal/fees', icon: 'fees', label: 'Fees & receipts', roles: ['STUDENT'] },
  { href: '/portal/courses', icon: 'courses', label: 'Courses', roles: ['ADMIN'] },
  { href: '/portal/users', icon: 'users', label: 'Users & approvals', roles: ['ADMIN'] },
  { href: '/portal/activity', icon: 'activity', label: 'Activity log', roles: ['ADMIN'] },
  { href: '/portal/integrations', icon: 'integrations', label: 'Integrations', roles: ['ADMIN', 'MARKETING'] },
  { href: '/portal/notifications', icon: 'bell', label: 'Notifications', roles: '*' },
  { href: '/portal/settings', icon: 'settings', label: 'My settings', roles: '*' },
];

function Shell({ children }) {
  const { user, loading, unread, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(false);
  const [dark, setDark] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setMini(localStorage.getItem('iit-sidebar') === 'mini');
    setDark(localStorage.getItem('iit-theme') === 'dark');
  }, []);
  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching((x) => !x); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const toggleMini = () => { setMini((m) => { localStorage.setItem('iit-sidebar', m ? 'full' : 'mini'); return !m; }); };
  const toggleDark = () => { setDark((d) => { localStorage.setItem('iit-theme', d ? 'light' : 'dark'); return !d; }); };

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => setOpen(false), [path]);

  // Always render children (pages guard themselves with withUser) so routes can be prerendered.
  if (loading || !user) return <div className="min-h-screen bg-neutral-50 p-8">{children}</div>;

  const items = MENU.filter((m) => m.roles === '*' || hasRole(user, ...m.roles));
  const isActive = (href) => (href === '/portal' ? path === '/portal' : path.startsWith(href));

  const staffSearch = !hasRole(user, 'STUDENT') || rolesOf(user).length > 1;
  const nav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {items.map((m) => (
        <Link key={m.href} href={m.href} title={mini ? m.label : undefined}
          className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive(m.href) ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/30' : 'text-neutral-300 hover:translate-x-0.5 hover:bg-white/10 hover:text-white'} ${mini ? 'lg:justify-center lg:px-2' : ''}`}>
          <Icon name={m.icon} className="shrink-0 opacity-90" />
          <span className={`flex-1 truncate ${mini ? 'lg:hidden' : ''}`}>{m.label}</span>
          {m.href === '/portal/notifications' && unread > 0 && (
            <span className={`badge bg-white text-brand-700 ${mini ? 'lg:absolute lg:top-0.5 lg:right-0.5 lg:px-1.5 lg:text-[10px]' : ''}`}>{unread}</span>
          )}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-neutral-950 transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mini ? 'lg:w-[72px]' : ''} ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className={`flex h-16 shrink-0 items-center px-5 ${mini ? 'lg:justify-center lg:px-2' : ''}`}>
          <Link href="/" className={mini ? 'lg:hidden' : ''}>
            <Image src="/logo-on-dark.png" alt="INTERNINFOTECH" width={477} height={75} className="h-auto w-[200px]" />
          </Link>
          {mini && <Link href="/" className="hidden font-display text-xl font-extrabold text-brand-400 lg:block" aria-label="INTERNINFOTECH home">IIT</Link>}
        </div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <button onClick={toggleMini} className="hidden items-center gap-2 border-t border-white/10 px-5 py-3 text-xs text-neutral-400 hover:text-white lg:flex" aria-label={mini ? 'Expand menu' : 'Collapse menu'}>
          <Icon name="chevron" size={16} className={`transition ${mini ? 'rotate-180' : ''}`} />{!mini && 'Collapse menu'}
        </button>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className={`flex min-w-0 flex-1 flex-col bg-neutral-50 ${dark ? 'theme-dark text-slate-800' : ''}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-(--surface)/90 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
          <div className="hidden text-sm text-slate-500 xl:block">Welcome back, <span className="font-semibold text-slate-800">{user.name}</span></div>
          {staffSearch ? (
            <button onClick={() => setSearching(true)} className="flex max-w-sm flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-400 transition hover:border-brand-300 hover:bg-white">
              <Icon name="search" size={16} /><span className="flex-1 truncate">Search students, leads, receipts…</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 text-[10px] text-slate-500 sm:inline">Ctrl K</kbd>
            </button>
          ) : <span className="flex-1" />}
          <div className="flex items-center gap-2 sm:gap-3">
            <button className="btn-ghost" onClick={toggleDark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
              <Icon name={dark ? 'sun' : 'moon'} />
            </button>
            <Link href="/portal/notifications" className="relative btn-ghost" aria-label="Notifications">
              <Icon name="bell" size={20} />
              {unread > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-brand-500" />}
            </Link>
            <span className="hidden gap-1 md:flex">
              {rolesOf(user).map((r) => <span key={r} className="badge bg-brand-100 text-brand-800">{ROLE_LABEL[r]}</span>)}
            </span>
            <button className="btn-outline btn-sm" onClick={logout}>Sign out</button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        <Toaster />
        {staffSearch && <CommandSearch open={searching} onClose={() => setSearching(false)} pages={items} />}
      </div>
    </div>
  );
}

export default function PortalShell({ children }) {
  return (
    <AuthProvider>
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-slate-400">Loading...</div>}>
        <Shell>{children}</Shell>
      </Suspense>
    </AuthProvider>
  );
}
