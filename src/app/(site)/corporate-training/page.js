import { getCourses } from '@/lib/courses';
import PageHero from '@/components/site/PageHero';
import { PAGE_IMAGES } from '@/lib/images';
import EnquiryForm from '@/components/site/EnquiryForm';

export const metadata = { title: 'Corporate Training', description: 'Custom IT training for your staff: AWS, DevOps, Python, cybersecurity and more.', alternates: { canonical: '/corporate-training' } };

const OFFER = [
  ['Cloud & DevOps', 'AWS, Azure, Docker, Kubernetes, CI/CD and Terraform for engineering and ops teams.'],
  ['Python & Automation', 'Python for automation, data handling and APIs for developers and analysts.'],
  ['Cybersecurity awareness', 'Secure practices, phishing awareness and hands-on labs for IT teams.'],
  ['AI for productivity', 'Prompt engineering and AI tools for everyday work across departments.'],
  ['System administration', 'Windows Server, Linux, networking and helpdesk skills for support teams.'],
  ['Full stack & modern web', 'React, Node.js and Django for product and development teams.'],
];

const STEPS = ['Share your goals and team size', 'We assess skills and propose a syllabus', 'Training on-site, at our centre or online', 'Assessments, certificates and a progress report'];

export default async function CorporatePage() {
  const courses = await getCourses();
  return (
    <>
      <PageHero image={PAGE_IMAGES.companies} imageAlt="A team of professionals in a training workshop" eyebrow="For companies" title={<>Upskill your team with training built around your stack</>} text="Short, practical programs delivered by working engineers, scheduled around your business." />
      <section className="py-16">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_460px]">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-neutral-950">What we can train your team on</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {OFFER.map(([t, d]) => (
                <div key={t} className="rounded-md border-t-4 border-brand-500 bg-white p-6 shadow-sm ring-1 ring-neutral-200">
                  <h3 className="font-semibold text-neutral-950">{t}</h3>
                  <p className="mt-1 text-sm text-slate-600">{d}</p>
                </div>
              ))}
            </div>
            <h2 className="mt-12 text-3xl font-extrabold tracking-tight text-neutral-950">How it works</h2>
            <ol className="mt-6 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-500 font-bold text-white">{i + 1}</span>
                  <span className="text-slate-700">{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <aside className="h-fit rounded-md bg-white p-7 shadow-xl ring-1 ring-neutral-200 lg:sticky lg:top-32">
            <h2 className="text-lg font-bold text-neutral-950">Request a training proposal</h2>
            <p className="mb-4 text-sm text-slate-500">We reply within one working day.</p>
            <EnquiryForm defaultType="COMPANY" lockType courses={courses.map((c) => c.title)} />
          </aside>
        </div>
      </section>
    </>
  );
}
