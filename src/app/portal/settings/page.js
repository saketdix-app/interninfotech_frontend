'use client';
import PhoneInput from '@/components/PhoneInput';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApi, PageHeader, Loading, Alert, Field, withUser } from '@/components/portal/ui';

function SettingsPage() {
  const { setUser } = useAuth();
  const { data, loading } = useApi('/me/profile');
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState({ error: '', ok: '' });

  useEffect(() => {
    if (!data) return;
    const p = data.profile || {};
    setF({
      name: data.user.name, email: data.user.email, phone: data.user.phone || '',
      profile: data.profile && {
        whatsappNumber: p.whatsappNumber || '', whatsappOptIn: p.whatsappOptIn, emailNotifications: p.emailNotifications,
        dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '', address: p.address || '', city: p.city || '', qualification: p.qualification || '',
        parentName: p.parentName || '', parentPhone: p.parentPhone || '', parentAltPhone: p.parentAltPhone || '', parentEmail: p.parentEmail || '',
      },
    });
  }, [data]);

  if (loading || !f) return <Loading />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setP = (k) => (e) => setF({ ...f, profile: { ...f.profile, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } });

  async function save(e) {
    e.preventDefault();
    setMsg({ error: '', ok: '' });
    try {
      const body = { name: f.name, email: f.email, phone: f.phone };
      if (f.profile) body.profile = { ...f.profile, dateOfBirth: f.profile.dateOfBirth || null };
      const r = await api('/me/profile', { method: 'PUT', body });
      setUser(r.user);
      setMsg({ error: '', ok: 'Your details have been saved.' });
    } catch (e2) { setMsg({ error: e2.message, ok: '' }); }
  }

  async function changePw(e) {
    e.preventDefault();
    try {
      await api('/auth/change-password', { method: 'POST', body: pw });
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg({ error: '', ok: 'Password changed.' });
    } catch (e2) { setPwMsg({ error: e2.message, ok: '' }); }
  }

  return (
    <>
      <PageHeader title="My settings" subtitle="Keep your contact details up to date." />
      {data.user.enrollmentNo && (
        <div className="card mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 p-4">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Enrollment no.</span>
          <span className="font-mono text-lg font-bold text-brand-700">{data.user.enrollmentNo}</span>
          <span className="text-xs text-slate-500">Quote this number when you contact the institute. It is printed on your receipts and certificates.</span>
        </div>
      )}
      <form onSubmit={save} className="space-y-6">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold text-neutral-950">Personal details</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Full name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
            <Field label="Email (used to log in)"><input className="input" type="email" required value={f.email} onChange={set('email')} /></Field>
            <Field label="Mobile"><PhoneInput value={f.phone} onChange={set('phone')} /></Field>
            {f.profile && <>
              <Field label="Date of birth"><input className="input" type="date" value={f.profile.dateOfBirth} onChange={setP('dateOfBirth')} /></Field>
              <Field label="Qualification"><input className="input" value={f.profile.qualification} onChange={setP('qualification')} placeholder="B.Tech, BCA, 12th..." /></Field>
              <Field label="City"><input className="input" value={f.profile.city} onChange={setP('city')} /></Field>
              <Field label="Address" className="sm:col-span-3"><textarea className="input" rows={2} value={f.profile.address} onChange={setP('address')} /></Field>
            </>}
          </div>
        </section>
        {f.profile && <>
          <section className="card p-5">
            <h2 className="mb-4 font-semibold text-neutral-950">Parent / guardian contact</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Parent / guardian name"><input className="input" value={f.profile.parentName} onChange={setP('parentName')} /></Field>
              <Field label="Parent email"><input className="input" type="email" value={f.profile.parentEmail} onChange={setP('parentEmail')} /></Field>
              <Field label="Parent mobile"><PhoneInput value={f.profile.parentPhone} onChange={setP('parentPhone')} /></Field>
              <Field label="Alternate mobile"><PhoneInput value={f.profile.parentAltPhone} onChange={setP('parentAltPhone')} /></Field>
            </div>
          </section>
          <section className="card p-5">
            <h2 className="mb-4 font-semibold text-neutral-950">Notifications</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp number"><input className="input" value={f.profile.whatsappNumber} onChange={setP('whatsappNumber')} placeholder="+91" /></Field>
              <div className="space-y-3 pt-6">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.profile.whatsappOptIn} onChange={setP('whatsappOptIn')} /> Send fee receipts and updates on WhatsApp</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.profile.emailNotifications} onChange={setP('emailNotifications')} /> Email me my fee receipts</label>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">You can also reply STOP on WhatsApp at any time to turn off WhatsApp messages, and START to turn them back on.</p>
          </section>
        </>}
        <Alert>{msg.error}</Alert><Alert tone="success">{msg.ok}</Alert>
        <button className="btn-primary">Save changes</button>
      </form>

      <form onSubmit={changePw} className="card mt-8 max-w-xl space-y-3 p-5">
        <h2 className="font-semibold text-neutral-950">Change password</h2>
        <Field label="Current password"><input className="input" type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
        <Field label="New password (min 8 characters)"><input className="input" type="password" minLength={8} required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field>
        <Alert>{pwMsg.error}</Alert><Alert tone="success">{pwMsg.ok}</Alert>
        <button className="btn-dark">Change password</button>
      </form>
    </>
  );
}

export default withUser(SettingsPage);
