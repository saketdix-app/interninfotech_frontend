'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense, ViewTransition, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AuthProvider, useAuth, ROLE_LABEL, hasRole, rolesOf } from '@/lib/auth';
import { Toaster } from '@/lib/toast';
import { Icon } from './icons';
import { t } from '@/lib/i18n';
import CommandSearch from './CommandSearch';
import { refreshAll } from './ui';
import { usePullToRefresh, useSwipe } from '@/lib/gestures';

const MENU = [
  { href: '/portal', icon: 'dashboard', label: t('portal.dashboard'), roles: '*' },
  { href: '/portal/leads', icon: 'leads', label: t('portal.leads'), roles: ['ADMIN', 'TELECALLER', 'COUNSELLOR', 'SALES', 'MARKETING'] },
  { href: '/portal/learn', icon: 'learn', label: t('portal.learn'), roles: ['STUDENT'] },
  { href: '/portal/my-exams', icon: 'exam', label: t('portal.myExams'), roles: ['STUDENT'] },
  { href: '/portal/exams', icon: 'exam', label: t('portal.exams'), roles: ['ADMIN', 'EXAM_COORDINATOR'] },
  { href: '/portal/my-interviews', icon: 'briefcase', label: t('portal.myInterviews'), roles: ['STUDENT'] },
  { href: '/portal/placements', icon: 'briefcase', label: t('portal.placements'), roles: ['ADMIN', 'TPO'] },
  { href: '/portal/batches', icon: 'batches', label: t('portal.batches'), roles: ['ADMIN', 'FACULTY', 'COUNSELLOR', 'ACCOUNTS'] },
  { href: '/portal/content', icon: 'content', label: t('portal.content'), roles: ['ADMIN', 'FACULTY'] },
  { href: '/portal/students', icon: 'students', label: t('portal.students'), roles: ['ADMIN', 'ACCOUNTS', 'COUNSELLOR', 'FACULTY'] },
  { href: '/portal/messages', icon: 'messages', label: t('portal.messages'), roles: ['ADMIN', 'COUNSELLOR', 'ACCOUNTS', 'FACULTY'] },
  { href: '/portal/payments', icon: 'payments', label: t('portal.payments'), roles: ['ADMIN', 'ACCOUNTS'] },
  { href: '/portal/fees', icon: 'fees', label: t('portal.fees'), roles: ['STUDENT'] },
  { href: '/portal/courses', icon: 'courses', label: t('portal.courses'), roles: ['ADMIN'] },
  { href: '/portal/users', icon: 'users', label: t('portal.users'), roles: ['ADMIN'] },
  { href: '/portal/activity', icon: 'activity', label: t('portal.activity'), roles: ['ADMIN'] },
  { href: '/portal/integrations', icon: 'integrations', label: t('portal.integrations'), roles: ['ADMIN', 'MARKETING'] },
  { href: '/portal/notifications', icon: 'bell', label: t('portal.notifications'), roles: '*' },
  { href: '/portal/settings', icon: 'settings', label: t('portal.settings'), roles: '*' },
];

// Phone bottom tabs: the first four of these that the user's roles can open, then "More".
const TAB_ORDER = ['/portal', '/portal/leads', '/portal/learn', '/portal/my-exams', '/portal/fees', '/portal/students', '/portal/batches',
  '/portal/placements', '/portal/exams', '/portal/payments', '/portal/content', '/portal/notifications'];
const SHORT = { Dashboard: 'Home', 'My learning': 'Learn', 'My exams': 'Exams', 'Fees & receipts': 'Fees', 'Study material': 'Material', 'Users & approvals': 'Users' };
const TAB_ICON = { '/portal': 'home' };

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

// Avatar button with the user's roles, settings and sign out (replaces the separate Sign out button).
function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800 ring-2 ring-transparent transition hover:ring-brand-200 active:scale-95">
        {initials(user.name)}
      </button>
      {open && (
        <div role="menu" className="anim-pop absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-(--surface) shadow-(--shadow-pop)">
          <div className="border-b border-slate-200 px-4 py-3">
            <p className="truncate font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-1">{rolesOf(user).map((r) => <span key={r} className="badge bg-brand-100 text-brand-800">{ROLE_LABEL[r]}</span>)}</div>
          </div>
          <Link role="menuitem" href="/portal/settings" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"><Icon name="settings" />My settings</Link>
          <Link role="menuitem" href="/portal/notifications" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"><Icon name="bell" />Notifications</Link>
          <button role="menuitem" onClick={onLogout} className="flex w-full items-center gap-3 border-t border-slate-200 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"><Icon name="logout" />Sign out</button>
        </div>
      )}
    </div>
  );
}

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
    // Follow the phone or computer's light/dark setting until the user picks one with the moon button.
    const saved = localStorage.getItem('iit-theme');
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setDark(saved ? saved === 'dark' : mq.matches);
    const follow = (e) => { if (!localStorage.getItem('iit-theme')) setDark(e.matches); };
    mq.addEventListener('change', follow);
    return () => mq.removeEventListener('change', follow);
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

  // Phones: pull down at the top to reload this screen's data; swipe the open menu left to close it.
  const onRefresh = useCallback(() => refreshAll(), []);
  const { pull, progress, refreshing } = usePullToRefresh(onRefresh, { enabled: !!user && !open && !searching });
  const drawer = useSwipe({ onLeft: () => setOpen(false) });

  // Always render children (pages guard themselves with withUser) so routes can be prerendered.
  if (loading || !user) return <div className="min-h-screen bg-neutral-50 p-8">{children}</div>;

  const items = MENU.filter((m) => m.roles === '*' || hasRole(user, ...m.roles));
  const tabs = TAB_ORDER.map((h) => items.find((m) => m.href === h)).filter(Boolean).slice(0, 4);
  const isActive = (href) => (href === '/portal' ? path === '/portal' : path.startsWith(href));

  const staffSearch = !hasRole(user, 'STUDENT') || rolesOf(user).length > 1;
  const nav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {items.map((m) => (
        <Link key={m.href} href={m.href} title={mini ? m.label : undefined} aria-current={isActive(m.href) ? 'page' : undefined}
          className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive(m.href) ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/30' : 'text-neutral-300 hover:translate-x-0.5 hover:bg-white/10 hover:text-white'} ${mini ? 'lg:justify-center lg:px-2' : ''}`}>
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
      <aside {...drawer.handlers} style={drawer.dx < 0 ? { transform: `translateX(${drawer.dx}px)`, transition: 'none' } : undefined}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-neutral-950 transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mini ? 'lg:w-[72px]' : ''} ${open ? 'translate-x-0' : '-translate-x-full'}`}>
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
      {open && <div className="anim-fade fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className={`flex min-w-0 flex-1 flex-col bg-neutral-50 ${dark ? 'theme-dark text-slate-800' : ''}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-(--surface)/90 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost -ml-2 px-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={22} /></button>
          <div className="hidden text-sm text-slate-500 xl:block">Welcome back, <span className="font-semibold text-slate-800">{user.name}</span></div>
          {staffSearch ? (
            <button onClick={() => setSearching(true)} className="flex max-w-sm min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-400 transition hover:border-brand-300 hover:bg-white">
              <Icon name="search" size={16} /><span className="flex-1 truncate"><span className="sm:hidden">Search</span><span className="hidden sm:inline">Search students, leads, receipts…</span></span>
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
            <UserMenu user={user} onLogout={logout} />
          </div>
        </header>
        {(pull > 0 || refreshing) && (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center lg:hidden" style={{ transform: `translateY(${pull * 0.6}px)` }} aria-live="polite">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-(--surface) text-brand-700 shadow-(--shadow-pop) ring-1 ring-slate-200">
              <span className={refreshing ? 'animate-spin' : ''} style={refreshing ? undefined : { transform: `rotate(${progress * 270}deg)`, opacity: 0.4 + progress * 0.6 }}><Icon name="refresh" size={18} /></span>
              <span className="sr-only">{refreshing ? 'Refreshing' : 'Pull to refresh'}</span>
            </span>
          </div>
        )}
        <main id="main" className="flex-1 p-4 pb-[calc(88px+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(88px+env(safe-area-inset-bottom))] lg:p-8"><ViewTransition name="page">{children}</ViewTransition></main>
        <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-(--surface)/95 pt-1.5 backdrop-blur lg:hidden" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
          {tabs.map((m) => (
            <Link key={m.href} href={m.href} aria-current={isActive(m.href) ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition active:scale-95 ${isActive(m.href) ? 'text-brand-700' : 'text-slate-500'}`}>
              {isActive(m.href) && <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-brand-700" />}
              <span className="relative"><Icon name={TAB_ICON[m.href] || m.icon} size={22} />
                {m.href === '/portal/notifications' && unread > 0 && <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-red-500" />}</span>
              {SHORT[m.label] || m.label}
            </Link>
          ))}
          <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 transition active:scale-95">
            <span className="relative"><Icon name="more" size={22} className="scale-150" />{unread > 0 && !tabs.some((t) => t.href === '/portal/notifications') && <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-red-500" />}</span>More
          </button>
        </nav>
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
