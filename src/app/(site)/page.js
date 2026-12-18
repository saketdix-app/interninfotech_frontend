import Link from 'next/link';
import Image from 'next/image';
import { getCourses } from '@/lib/courses';
import CourseCard from '@/components/site/CourseCard';
import EnquiryForm from '@/components/site/EnquiryForm';
import PageHero from '@/components/site/PageHero';
import TrustBand from '@/components/site/TrustBand';
import PlacedStudents from '@/components/site/PlacedStudents';
import GoogleRating from '@/components/site/GoogleRating';
import { PAGE_IMAGES } from '@/lib/images';
import { SITE } from '@/lib/site';

const STATS = [
  ['7+', 'Career & custom programs'],
  ['35+', 'Tools & technologies'],
  ['100%', 'Job guarantee programs*'],
  ['6–8', 'Months, classroom in Indore'],
];

const AUDIENCES = [
  {
    title: 'Individuals', image: PAGE_IMAGES.individuals, type: 'INDIVIDUAL', href: '/contact?type=INDIVIDUAL', cta: 'Get free counselling',
    text: 'Students, freshers and working professionals who want a job-ready skill in cloud, networking, development or security.',
    points: ['Hands-on labs on real tools', 'Internship & placement support', 'Flexible batch timings'],
  },
  {
    title: 'Colleges', image: PAGE_IMAGES.colleges, type: 'COLLEGE', href: '/college-programs', cta: 'Plan a campus program',
    text: 'Placement-focused training, workshops and bootcamps for your students, on campus or at our Indore centre.',
    points: ['Semester & vacation bootcamps', 'Industry projects & certificates', 'Placement readiness modules'],
  },
  {
    title: 'Companies', image: PAGE_IMAGES.companies, type: 'COMPANY', href: '/corporate-training', cta: 'Request a proposal',
    text: 'Upskill your team on AWS, DevOps, Python, cybersecurity and more with a syllabus built around your stack.',
    points: ['Custom syllabus & schedule', 'On-site or virtual delivery', 'Skill assessment & reports'],
  },
];

const WHY = [
  ['Expert trainers', 'Learn from engineers with real industry experience, not just certificates.'],
  ['Practical labs', 'Every concept is practised on live systems, servers and cloud accounts.'],
  ['AI prompt engineering', 'Included in every course, so you learn to work faster with AI tools.'],
  ['Placement support', 'Resume building, mock interviews and job referrals until you are placed.'],
  ['Student portal', 'Study material, batch updates, fee receipts and notices in one place.'],
  ['Custom programs', 'Short courses and tailored training for colleges and companies.'],
];

export default async function Home() {
  const courses = await getCourses();
  const career = courses.filter((c) => !c.isCustom);
  return (
    <>
      <PageHero tall image={PAGE_IMAGES.home} imageAlt="Students learning in an INTERNINFOTECH classroom" eyebrow="IT Training Institute · Indore"
        title="We turn learners into job-ready IT professionals."
        text="INTERNINFOTECH delivers hands-on training in Cloud, System Engineering, Python, DevOps and more to individuals, colleges and companies.">
        <Link href="/contact" className="btn-primary px-10 py-4 text-lg sm:py-5">Talk to our team</Link>
        <Link href="/courses" className="btn-line px-8 py-4 text-lg sm:py-5">Explore courses</Link>
        <GoogleRating className="w-fit! self-start sm:basis-full" />
      </PageHero>

      {/* Stats + quick enquiry */}
      <section id="enquire" className="bg-neutral-50 py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_480px]">
          <div className="flex flex-col justify-center">
            <h2 className="text-4xl font-extrabold tracking-tight text-neutral-950">Book a free counselling session</h2>
            <p className="mt-4 max-w-xl text-lg text-neutral-500">For yourself, your college or your company. A counsellor will call you within one working day.</p>
            <dl className="mt-10 grid grid-cols-2 gap-8 sm:grid-cols-4">
              {STATS.map(([n, l]) => (
                <div key={l} className="border-l-4 border-brand-500 pl-4">
                  <dt className="font-display text-3xl font-extrabold text-neutral-950">{n}</dt>
                  <dd className="mt-1 text-sm text-neutral-500">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-md bg-white p-7 shadow-xl ring-1 ring-neutral-200">
            <EnquiryForm compact courses={courses.map((c) => c.title)} />
          </div>
        </div>
      </section>

      <PlacedStudents />

      {/* Courses */}
      <section className="py-20">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-wider text-brand-700 uppercase">Our programs</p>
              <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-neutral-950">Courses that take you from beginner to job-ready</h2>
            </div>
            <Link href="/courses" className="btn-outline">View all courses</Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {career.slice(0, 6).map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
          {!courses.length && <p className="mt-8 text-slate-500">Courses will appear here once the backend is running.</p>}
        </div>
      </section>

      {/* Audiences */}
      <section className="bg-neutral-50 py-20">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wider text-brand-700 uppercase">Training for everyone</p>
            <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-neutral-950">Individuals, colleges and companies</h2>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {AUDIENCES.map((a) => (
              <div key={a.title} className="flex flex-col overflow-hidden rounded-md bg-white shadow-sm">
                <div className="relative h-48 border-b-4 border-brand-500">
                  <Image src={a.image} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
                </div>
                <div className="flex flex-1 flex-col p-8">
                <h3 className="text-2xl font-extrabold text-neutral-950">{a.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{a.text}</p>
                <ul className="mt-5 mb-6 space-y-2 text-sm">
                  {a.points.map((p) => (
                    <li key={p} className="flex gap-2"><span className="text-brand-600">✓</span>{p}</li>
                  ))}
                </ul>
                <Link href={a.href} className="btn-dark mt-auto self-start">{a.cta}</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TrustBand />

      {/* Why us */}
      <section className="py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-md">
            <Image src={PAGE_IMAGES.students} alt="Students at INTERNINFOTECH, Indore" placeholder="blur" sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wider text-brand-700 uppercase">Why INTERNINFOTECH</p>
            <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-neutral-950">We train on the tools companies actually use</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {WHY.map(([t, d]) => (
                <div key={t}>
                  <h3 className="font-semibold text-neutral-950">{t}</h3>
                  <p className="mt-1 text-sm text-slate-600">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-6 rounded-md bg-neutral-950 px-8 py-12 text-white md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-extrabold">Not sure which course is right for you?</h2>
              <p className="mt-2 text-neutral-400">Talk to a counsellor. It is free and takes 10 minutes.</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <a href={SITE.phoneHref} className="btn-primary px-6 py-3">Call {SITE.phone}</a>
              <Link href="/contact" className="btn border-2 border-white px-6 py-3 text-white hover:bg-white hover:text-neutral-950">Send enquiry</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
