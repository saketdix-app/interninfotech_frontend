'use client';
import { useEffect } from 'react';
import Link from 'next/link';

// Shown when a page crashes: explains it plainly and offers a retry instead of a blank screen.
export default function Error({ error, retry }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-neutral-50 px-6 py-24">
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /></svg>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-neutral-950">Something went wrong</h1>
        <p className="mt-2 text-slate-500">This part of the page could not load. It is usually a brief connection problem. Please try again.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => retry()} className="btn-primary px-6 py-3">Try again</button>
          <Link href="/" className="btn-outline px-6 py-3">Go to the home page</Link>
        </div>
      </div>
    </main>
  );
}
