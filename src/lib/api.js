// Browser-side API client. The token is stored in localStorage after login.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem('iit_token'));
export const setToken = (t) => (t ? localStorage.setItem('iit_token', t) : localStorage.removeItem('iit_token'));

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method, headers, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the backend running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && typeof window !== 'undefined' && !path.startsWith('/auth/login')) {
      setToken(null);
      window.location.href = '/login';
    }
    const detail = data.details?.[0]?.message;
    throw new ApiError(res.status, detail ? `${data.error}: ${detail}` : data.error || 'Request failed', data.details);
  }
  return data;
}

// Open a protected file (PDF receipt, study material) in a new tab.
export async function openFile(path, { download = false, filename } = {}) {
  const win = download ? null : window.open('', '_blank');
  const res = await fetch(`${API_URL}/api${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) {
    win?.close();
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.error || 'Could not open file');
  }
  const url = URL.createObjectURL(await res.blob());
  if (download) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'download';
    a.click();
  } else if (win) {
    win.location.href = url;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Formats: money in Indian grouping (₹1,15,000), dates as "18 Dec 2026" (never ambiguous 12/11 vs 11/12),
// times always in India time with the zone shown ("4:17 pm IST"), so staff or students abroad read the same time.
export const TZ = 'Asia/Kolkata';
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '-');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ, timeZoneName: 'short' }) : '-');
// For CSV exports: sortable ISO-style text in India time, e.g. "2026-12-18 16:17" (Excel and Sheets read it as a date).
export const isoDateTime = (d, withTime = true) => {
  if (!d) return '';
  const s = new Date(d).toLocaleString('sv-SE', { timeZone: TZ, hour12: false });
  return withTime ? s.slice(0, 16) : s.slice(0, 10);
};
export const titleCase = (s) => (s ? String(s).replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : '');

// Study material: ask the API for a short-lived link (S3 or local stream) and open it.
export async function contentUrl(id, { download = false } = {}) {
  return api(`/content/${id}/url${download ? '?download=1' : ''}`);
}

export async function openContent(id, { download = false } = {}) {
  const win = download ? null : window.open('', '_blank');
  try {
    const { url } = await contentUrl(id, { download });
    if (download) window.location.href = url;
    else if (win) win.location.href = url;
  } catch (e) {
    win?.close();
    throw e;
  }
}

// Multipart upload with progress (fetch has no upload progress). onProgress gets 0-100.
export function uploadWithProgress(path, form, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/api${path}`);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new ApiError(xhr.status, data.details?.[0]?.message ? `${data.error}: ${data.details[0].message}` : data.error || 'Upload failed'));
    };
    xhr.onerror = () => reject(new ApiError(0, 'Upload failed. Check your connection and try again.'));
    xhr.send(form);
  });
}

export const fileSize = (b) => (!b ? '' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
