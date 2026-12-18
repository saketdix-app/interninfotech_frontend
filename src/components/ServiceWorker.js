'use client';
import { useEffect } from 'react';

// Registers /sw.js in production so the portal can be installed and shows an offline page without a connection.
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
