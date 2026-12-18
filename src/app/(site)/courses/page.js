import PageHero from '@/components/site/PageHero';
import { PAGE_IMAGES } from '@/lib/images';
import { getCourses } from '@/lib/courses';
import CourseCard from '@/components/site/CourseCard';
import Link from 'next/link';

export const metadata = {
  title: 'Courses',
  description: 'Career programs with placement support, short-term skill courses and custom IT training at our Indore centre.',
  alternates: { canonical: '/courses' },
};

export default async function CoursesPage() {
  const courses = await getCourses();
  return (
    <>
      <PageHero image={PAGE_IMAGES.courses} imageAlt="Students working on laptops in a computer lab" title={<>Our courses</>} text="Career programs with placement support, short-term skill courses and custom training. All classroom-based at our Indore centre." />
      <section className="py-14">
        <div className="container-x grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
        {!courses.length && <p className="container-x text-slate-500">Courses will appear here once the backend is running.</p>}
        <div className="container-x mt-12 text-center">
          <p className="text-slate-600">Need something specific for your college or team?</p>
          <Link href="/contact?type=COMPANY" className="btn-dark mt-3">Ask for a custom program</Link>
        </div>
      </section>
    </>
  );
}
