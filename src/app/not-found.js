import Link from 'next/link';
import Image from 'next/image';

export const metadata = { title: 'Page not found', robots: { index: false } };

// Branded 404 for any address that does not exist.
export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col bg-neutral-950 text-white">
      <div className="container-x flex h-20 items-center">
        <Link href="/" aria-label="INTERNINFOTECH home"><Image src="/logo-on-dark.png" alt="INTERNINFOTECH" width={477} height={75} className="h-8 w-auto" /></Link>
      </div>
      <div className="container-x flex flex-1 flex-col justify-center py-16">
        <p className="font-display text-7xl font-extrabold text-brand-500 sm:text-8xl">404</p>
        <h1 className="mt-4 max-w-xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">This page took a different career path.</h1>
        <p className="mt-4 max-w-lg text-lg text-neutral-400">The link may be old or mistyped. These will get you back on track:</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="btn-primary px-6 py-3 text-base">Go to the home page</Link>
          <Link href="/courses" className="btn border border-white/25 px-6 py-3 text-base text-white hover:bg-white hover:text-neutral-950">Browse courses</Link>
          <Link href="/portal" className="btn px-6 py-3 text-base text-neutral-300 hover:text-white">Open the portal →</Link>
        </div>
      </div>
    </main>
  );
}
