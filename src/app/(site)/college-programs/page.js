import { getCourses } from '@/lib/courses';
import PageHero from '@/components/site/PageHero';
import { PAGE_IMAGES } from '@/lib/images';
import EnquiryForm from '@/components/site/EnquiryForm';

export const metadata = { title: 'College Programs', description: 'Placement-focused IT training, workshops and bootcamps for colleges.', alternates: { canonical: '/college-programs' } };

const PROGRAMS = [
  ['Placement bootcamps', 'Intensive 2 to 6 week programs that make final-year students interview-ready.'],
  ['Semester add-on courses', 'Credit-friendly courses in cloud, Python, networking and web development.'],
  ['Workshops & seminars', 'One or two day hands-on workshops on trending technologies.'],
  ['Internships', 'Project-based internships with mentoring and certificates.'],
  ['Faculty development', 'Train-the-trainer programs to bring new technologies into your curriculum.'],
  ['Hackathons & projects', 'Guided industry projects that students can show in interviews.'],
];

export default async function CollegePage() {
  const courses = await getCourses();
  return (
    <>
      <PageHero image={PAGE_IMAGES.colleges} imageAlt="College students in a training session" eyebrow="For colleges & universities" title={<>Make your students industry-ready before they graduate</>} text="On-campus or at our Indore centre, designed with your Training & Placement team." />
      <section className="py-16">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_460px]">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-neutral-950">Programs for your campus</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {PROGRAMS.map(([t, d]) => (
                <div key={t} className="rounded-md border-t-4 border-brand-500 bg-white p-6 shadow-sm ring-1 ring-neutral-200">
                  <h3 className="font-semibold text-neutral-950">{t}</h3>
                  <p className="mt-1 text-sm text-slate-600">{d}</p>
                </div>
              ))}
            </div>
          </div>
          <aside className="h-fit rounded-md bg-white p-7 shadow-xl ring-1 ring-neutral-200 lg:sticky lg:top-32">
            <h2 className="text-lg font-bold text-neutral-950">Plan a program for your college</h2>
            <p className="mb-4 text-sm text-slate-500">Tell us about your students and we will suggest a plan.</p>
            <EnquiryForm defaultType="COLLEGE" lockType courses={courses.map((c) => c.title)} />
          </aside>
        </div>
      </section>
    </>
  );
}
