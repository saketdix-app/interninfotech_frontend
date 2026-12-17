'use client';
import { useState } from 'react';
import { api, inr } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Modal, Field, withUser } from '@/components/portal/ui';

function CoursesAdmin() {
  const { data, error, loading, reload } = useApi('/courses');
  const [editing, setEditing] = useState(null);
  return (
    <>
      <PageHeader title="Courses" subtitle="Courses shown on the public website and used for enrollments.">
        <button className="btn-primary" onClick={() => setEditing({})}>+ New course</button>
      </PageHeader>
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Course</th><th>Duration</th><th>Fee</th><th>Batches / enrolled</th><th>Website</th><th></th></tr></thead>
            <tbody>
              {data?.map((c) => (
                <tr key={c.id}>
                  <td><p className="font-medium">{c.title}</p><p className="text-xs text-slate-500">/courses/{c.slug}{c.isCustom && ' · custom'}</p></td>
                  <td>{c.durationMonths ? `${c.durationMonths} months` : '-'}</td>
                  <td>{c.fee ? inr(c.fee) : '-'}</td>
                  <td>{c._count.batches} / {c._count.enrollments}</td>
                  <td>{c.isPublished ? <span className="badge bg-emerald-100 text-emerald-700">Published</span> : <span className="badge bg-slate-100 text-slate-500">Hidden</span>}</td>
                  <td className="text-right"><button className="btn-ghost btn-sm" onClick={() => setEditing(c)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <CourseForm course={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}

function CourseForm({ course, onClose, onSaved }) {
  const [f, setF] = useState({
    title: course.title || '', slug: course.slug || '', tagline: course.tagline || '', description: course.description || '',
    durationMonths: course.durationMonths ?? '', fee: course.fee ? Number(course.fee) : '', highlight: course.highlight || '',
    tools: Array.isArray(course.tools) ? course.tools.join(', ') : '', isCustom: !!course.isCustom, isPublished: course.isPublished ?? true, sortOrder: course.sortOrder ?? 0,
  });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function save(e) {
    e.preventDefault();
    const body = {
      ...f, slug: f.slug || undefined, durationMonths: f.durationMonths === '' ? null : Number(f.durationMonths),
      fee: f.fee === '' ? null : Number(f.fee), sortOrder: Number(f.sortOrder || 0),
      tools: f.tools.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try { await api(course.id ? `/courses/${course.id}` : '/courses', { method: course.id ? 'PATCH' : 'POST', body }); onSaved(); } catch (e2) { setErr(e2.message); }
  }
  return (
    <Modal open onClose={onClose} title={course.id ? 'Edit course' : 'New course'} wide>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <Field label="Title"><input className="input" required value={f.title} onChange={set('title')} /></Field>
        <Field label="URL slug (optional)"><input className="input" value={f.slug} onChange={set('slug')} placeholder="auto from title" /></Field>
        <Field label="Tagline" className="sm:col-span-2"><input className="input" value={f.tagline} onChange={set('tagline')} /></Field>
        <Field label="Description" className="sm:col-span-2"><textarea className="input" rows={4} value={f.description} onChange={set('description')} /></Field>
        <Field label="Tools / topics (comma separated)" className="sm:col-span-2"><input className="input" value={f.tools} onChange={set('tools')} /></Field>
        <Field label="Duration (months)"><input className="input" type="number" min="1" value={f.durationMonths} onChange={set('durationMonths')} /></Field>
        <Field label="Standard fee (₹)"><input className="input" type="number" min="0" value={f.fee} onChange={set('fee')} /></Field>
        <Field label="Highlight badge"><input className="input" value={f.highlight} onChange={set('highlight')} placeholder="100% Job Guarantee" /></Field>
        <Field label="Display order"><input className="input" type="number" value={f.sortOrder} onChange={set('sortOrder')} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isPublished} onChange={set('isPublished')} /> Show on website</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isCustom} onChange={set('isCustom')} /> Custom / tailored program</label>
        <div className="sm:col-span-2"><Alert>{err}</Alert></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save course</button>
        </div>
      </form>
    </Modal>
  );
}

export default withUser(CoursesAdmin);
