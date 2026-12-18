import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCourse, getCourses, toolsOf } from '@/lib/courses';
import EnquiryForm from '@/components/site/EnquiryForm';
import PageHero from '@/components/site/PageHero';
import { courseImage } from '@/lib/images';
import { SITE, jsonLdScript } from '@/lib/site';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = await getCourse(slug);
  if (!c) return { title: 'Course' };
  const description = c.tagline || c.description?.slice(0, 155);
  return {
    title: c.title,
    description,
    alternates: { canonical: `/courses/${c.slug}` },
    openGraph: { title: `${c.title} | ${SITE.name}`, description, url: `/courses/${c.slug}`, type: 'website' },
  };
}

async function CourseDetail({ params }) {
  const { slug } = await params;
  const [course, all] = await Promise.all([getCourse(slug), getCourses()]);
  if (!course) notFound();
  const tools = toolsOf(course);
  // Course rich result for Google: provider, mode and length.
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.tagline || course.description?.slice(0, 300) || course.title,
    url: `${SITE.url}/courses/${course.slug}`,
    provider: { '@type': 'EducationalOrganization', '@id': `${SITE.url}/#organization`, name: SITE.name, sameAs: SITE.url },
    inLanguage: 'en-IN',
    ...(tools.length ? { teaches: tools.join(', ') } : {}),
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: /online/i.test(course.mode || '') ? 'Online' : 'Onsite',
      location: { '@type': 'Place', name: SITE.name, address: `${SITE.address.street}, ${SITE.address.city}` },
      ...(course.durationMonths ? { courseWorkload: `P${course.durationMonths}M` } : {}),
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(ld)} />
      <PageHero image={courseImage(course.slug)} imageAlt={`${course.title} course`} eyebrow={course.durationMonths ? `${course.durationMonths} months · ${course.mode || 'Classroom'}` : course.mode} title={course.title} text={course.tagline}>
        <Link href="#enquire" className="btn-primary px-8 py-4 text-base">Get fees & batch dates</Link>
        {course.highlight && <span className="inline-flex items-center rounded-md bg-neutral-950 px-4 py-2 text-sm font-bold text-white">{course.highlight}</span>}
        <Link href="/courses" className="self-center text-sm font-medium text-neutral-500 hover:text-neutral-950">← All courses</Link>
      </PageHero>
      <section className="py-14">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_420px]">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-neutral-950">About this course</h2>
            <p className="mt-3 leading-relaxed whitespace-pre-line text-slate-700">{course.description}</p>
            {tools.length > 0 && (
              <>
                <h2 className="mt-10 text-3xl font-extrabold tracking-tight text-neutral-950">What you will learn</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {tools.map((t) => (
                    <div key={t} className="flex items-center gap-3 rounded-md border border-neutral-200 px-4 py-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-sm text-brand-800">✓</span>
                      <span className="font-medium text-slate-700">{t}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          <aside id="enquire" className="h-fit scroll-mt-32 rounded-md bg-white p-7 shadow-xl ring-1 ring-neutral-200 lg:sticky lg:top-32">
            <h2 className="text-lg font-bold text-neutral-950">Enquire about this course</h2>
            <p className="mb-4 text-sm text-slate-500">Get fees, batch dates and a free counselling call.</p>
            <EnquiryForm compact courses={all.map((c) => c.title)} />
          </aside>
        </div>
      </section>
    </>
  );
}

export default function CoursePage({ params }) {
  return (
    <Suspense fallback={<div className="container-x py-20 text-slate-400">Loading course...</div>}>
      <CourseDetail params={params} />
    </Suspense>
  );
}
