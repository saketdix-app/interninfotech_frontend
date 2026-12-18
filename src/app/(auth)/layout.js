import Link from 'next/link';
import Image from 'next/image';

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-neutral-950 p-12 text-white lg:flex">
        <div className="absolute inset-0 bg-[url('/students.jpg')] bg-cover bg-center opacity-25" />
        <Link href="/" className="relative inline-block w-fit">
          <Image src="/logo-on-dark.png" alt="INTERNINFOTECH" width={477} height={75} className="h-12 w-auto" />
        </Link>
        <div className="relative">
          <h2 className="text-5xl leading-tight font-extrabold tracking-tight">One portal for students and staff</h2>
          <p className="mt-3 max-w-md text-neutral-300">Study material for your batches, fee receipts, leads and follow-ups, all in one place.</p>
        </div>
        <p className="relative text-xs text-slate-500">© INTERNINFOTECH, Indore</p>
      </div>
      <main id="main" className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-block lg:hidden">
            <Image src="/logo.png" alt="INTERNINFOTECH" width={180} height={40} className="h-8 w-auto" />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
