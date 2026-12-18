'use client';
import { useReportWebVitals } from 'next/web-vitals';

// Core Web Vitals (LCP, CLS, INP, FCP, TTFB). In development they print to the browser console;
// set NEXT_PUBLIC_VITALS_URL to send them to an analytics endpoint in production.
export default function WebVitals() {
  useReportWebVitals((m) => {
    const url = process.env.NEXT_PUBLIC_VITALS_URL;
    if (url) navigator.sendBeacon?.(url, JSON.stringify({ name: m.name, value: m.value, rating: m.rating, page: location.pathname }));
    else if (process.env.NODE_ENV !== 'production') console.info(`[web-vitals] ${m.name} ${Math.round(m.value)} (${m.rating})`);
  });
  return null;
}
