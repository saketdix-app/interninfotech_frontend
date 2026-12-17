// Server-side course data for the public website (cached for a few minutes).
import { cacheLife } from 'next/cache';

const API = process.env.API_URL || 'http://localhost:4000';

export async function getCourses() {
  'use cache';
  cacheLife('minutes');
  try {
    const res = await fetch(`${API}/api/courses/public`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function getCourse(slug) {
  'use cache';
  cacheLife('minutes');
  try {
    const res = await fetch(`${API}/api/courses/public/${encodeURIComponent(slug)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const toolsOf = (c) => (Array.isArray(c?.tools) ? c.tools : []);
