import { SITE } from '@/lib/site';
import { getCourses } from '@/lib/courses';

// sitemap.xml: public pages plus one entry per published course.
export default async function sitemap() {
  const pages = [
    ['', 1, 'weekly'],
    ['/courses', 0.9, 'weekly'],
    ['/corporate-training', 0.8, 'monthly'],
    ['/college-programs', 0.8, 'monthly'],
    ['/contact', 0.7, 'yearly'],
    ['/verify', 0.4, 'yearly'],
  ].map(([path, priority, changeFrequency]) => ({ url: `${SITE.url}${path}`, priority, changeFrequency }));
  const courses = (await getCourses()).map((c) => ({
    url: `${SITE.url}/courses/${c.slug}`,
    lastModified: c.updatedAt ? new Date(c.updatedAt) : undefined,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));
  return [...pages, ...courses];
}
