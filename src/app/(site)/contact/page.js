import PageHero from '@/components/site/PageHero';
import { PAGE_IMAGES } from '@/lib/images';
import { getCourses } from '@/lib/courses';
import EnquiryForm from '@/components/site/EnquiryForm';

export const metadata = {
  title: 'Contact & Enquiry',
  description: 'Send an enquiry or book free counselling. A counsellor from INTERNINFOTECH, Indore will call you within one working day.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const courses = await getCourses();
  return (
    <>
    <PageHero image={PAGE_IMAGES.contact} imageAlt="A counsellor talking with a student" eyebrow="Contact us" title="Let's talk about your goals." text="Whether you want to learn, train your students or upskill your team, send us an enquiry and a counsellor will call you." />
    <section className="bg-neutral-50 py-16">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-neutral-950">Reach us</h2>
          <dl className="mt-8 space-y-5 text-sm">
            <div><dt className="font-semibold text-neutral-950">Visit us</dt><dd className="text-slate-600">404, 4th Floor, Vibrant Business Tower, AB Road, Indore</dd></div>
            <div><dt className="font-semibold text-neutral-950">Call</dt><dd><a href="tel:+919826064440" className="text-brand-700">+91 98260 64440</a></dd></div>
            <div><dt className="font-semibold text-neutral-950">Email</dt><dd><a href="mailto:contact@interninfotech.com" className="text-brand-700">contact@interninfotech.com</a></dd></div>
            <div><dt className="font-semibold text-neutral-950">WhatsApp</dt><dd><a href="https://wa.me/919826064440" className="text-brand-700" target="_blank" rel="noreferrer">Chat with us</a></dd></div>
          </dl>
        </div>
        <div className="rounded-md bg-white p-6 shadow-xl ring-1 ring-neutral-200 sm:p-8">
          <h2 className="mb-5 text-xl font-bold text-neutral-950">Send an enquiry</h2>
          <EnquiryForm courses={courses.map((c) => c.title)} />
        </div>
      </div>
    </section>
    </>
  );
}
