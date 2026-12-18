import Link from 'next/link';
import Image from 'next/image';
import { SITE } from '@/lib/site';
import SocialIcon from './SocialIcon';
import GoogleRating from './GoogleRating';

export default function Footer() {
  return (
    <footer className="mt-auto bg-neutral-950 text-neutral-300">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <Image src="/logo-on-dark.png" alt="INTERNINFOTECH" width={477} height={75} className="h-9 w-auto" />
          <p className="mt-4 text-sm leading-relaxed text-neutral-400">
            Job-oriented IT training in Indore. Classroom programs, internships and placement support for students, colleges and companies.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Programs</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/courses/certified-system-engineer" className="hover:text-white">Certified System Engineer</Link></li>
            <li><Link href="/courses/devops-engineer" className="hover:text-white">DevOps & Cloud</Link></li>
            <li><Link href="/courses/full-stack-developer" className="hover:text-white">Full Stack Developer</Link></li>
            <li><Link href="/courses/python-programming" className="hover:text-white">Python Programming</Link></li>
            <li><Link href="/courses" className="hover:text-white">All courses</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Training for</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/contact?type=INDIVIDUAL" className="hover:text-white">Individuals</Link></li>
            <li><Link href="/college-programs" className="hover:text-white">Colleges & Universities</Link></li>
            <li><Link href="/corporate-training" className="hover:text-white">Companies</Link></li>
            <li><Link href="/login" className="hover:text-white">Student & Staff Login</Link></li>
            <li><Link href="/verify" className="hover:text-white">Verify a certificate</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Contact</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><a href={SITE.google.url} target="_blank" rel="noreferrer" className="hover:text-white"><address className="not-italic">{SITE.address.street}, {SITE.address.city} {SITE.address.postalCode}</address></a></li>
            <li><a href={SITE.phoneHref} className="hover:text-white">{SITE.phone}</a></li>
            <li><a href={`mailto:${SITE.email}`} className="hover:text-white">{SITE.email}</a></li>
          </ul>
          <div className="mt-5 flex gap-2">
            <a href={SITE.social.instagram} target="_blank" rel="noreferrer" aria-label="INTERNINFOTECH on Instagram" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-neutral-950"><SocialIcon name="instagram" size={18} /></a>
            <a href={SITE.social.linkedin} target="_blank" rel="noreferrer" aria-label="INTERNINFOTECH on LinkedIn" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-neutral-950"><SocialIcon name="linkedin" size={18} /></a>
          </div>
          <GoogleRating tone="dark" className="mt-4" />
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap justify-between gap-2 py-5 text-xs text-neutral-500"><span>© INTERNINFOTECH, Indore, India. All rights reserved.</span><span>Prices in INR · Times in IST</span></div>
      </div>
    </footer>
  );
}
