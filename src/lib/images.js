// Page and course photos (free Unsplash License, credits in README.md).
export const PAGE_IMAGES = {
  home: '/images/home.jpg',
  courses: '/images/courses.jpg',
  companies: '/images/companies.jpg',
  colleges: '/images/colleges.jpg',
  individuals: '/images/individuals.jpg',
  contact: '/images/contact.jpg',
};

const COURSE_IMAGES = {
  'certified-system-engineer': '/images/course-system-engineer.jpg',
  'full-stack-developer': '/images/course-full-stack.jpg',
  'devops-engineer': '/images/course-devops.jpg',
  'ai-ml-data-science': '/images/course-ai-ml.jpg',
  cybersecurity: '/images/course-cybersecurity.jpg',
  'python-programming': '/images/course-python.jpg',
  'custom-training': '/images/companies.jpg',
};

// Courses added later from the admin fall back to the general courses photo.
export const courseImage = (slug) => COURSE_IMAGES[slug] || PAGE_IMAGES.courses;
