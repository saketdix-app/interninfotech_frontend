import Link from 'next/link';
import Image from 'next/image';
import { courseImage } from '@/lib/images';
import { toolsOf } from '@/lib/courses';

export default function CourseCard({ course }) {
  const tools = toolsOf(course);
  return (
    <Link href={`/courses/${course.slug}`} className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md">
      <div className="relative h-40 overflow-hidden bg-neutral-900">
        <Image src={courseImage(course.slug)} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-6">
      <div className="flex items-center justify-between">
        <span className="badge bg-brand-100 text-brand-800">{course.durationMonths ? `${course.durationMonths} Months` : 'Flexible'}</span>
        {course.highlight && <span className="badge bg-neutral-900 text-white">{course.highlight}</span>}
      </div>
      <h3 className="mt-4 text-lg font-bold text-neutral-950 group-hover:text-brand-700">{course.title}</h3>
      {course.tagline && <p className="mt-1 text-sm text-slate-500">{course.tagline}</p>}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {tools.slice(0, 7).map((t) => (
          <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t}</span>
        ))}
        {tools.length > 7 && <span className="rounded-md px-2 py-0.5 text-xs text-slate-400">+{tools.length - 7} more</span>}
      </div>
      <span className="mt-auto pt-5 text-sm font-semibold text-brand-700">View details →</span>
      </div>
    </Link>
  );
}
