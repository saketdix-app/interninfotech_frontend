// Page and course photos (free Unsplash License, credits in README.md).
// Imported statically so Next.js knows their size and makes a tiny blurred preview:
// pass `placeholder="blur"` to <Image> and the photo fades in instead of popping in over a dark box.
import home from '../../public/images/home.jpg';
import courses from '../../public/images/courses.jpg';
import companies from '../../public/images/companies.jpg';
import colleges from '../../public/images/colleges.jpg';
import individuals from '../../public/images/individuals.jpg';
import contact from '../../public/images/contact.jpg';
import students from '../../public/students.jpg';
import systemEngineer from '../../public/images/course-system-engineer.jpg';
import fullStack from '../../public/images/course-full-stack.jpg';
import devops from '../../public/images/course-devops.jpg';
import aiMl from '../../public/images/course-ai-ml.jpg';
import cybersecurity from '../../public/images/course-cybersecurity.jpg';
import python from '../../public/images/course-python.jpg';

export const PAGE_IMAGES = { home, courses, companies, colleges, individuals, contact, students };

const COURSE_IMAGES = {
  'certified-system-engineer': systemEngineer,
  'full-stack-developer': fullStack,
  'devops-engineer': devops,
  'ai-ml-data-science': aiMl,
  cybersecurity,
  'python-programming': python,
  'custom-training': companies,
};

// Courses added later from the admin fall back to the general courses photo.
export const courseImage = (slug) => COURSE_IMAGES[slug] || PAGE_IMAGES.courses;
