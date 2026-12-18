'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import PhoneInput from '@/components/PhoneInput';

const TYPES = [
  { key: 'INDIVIDUAL', label: 'Individual', hint: 'I want to learn' },
  { key: 'COLLEGE', label: 'College', hint: 'Train our students' },
  { key: 'COMPANY', label: 'Company', hint: 'Train our staff' },
];

const empty = { name: '', email: '', phone: '', city: '', organization: '', designation: '', teamSize: '', courseInterest: '', message: '', website: '' };

export default function EnquiryForm({ defaultType = 'INDIVIDUAL', courses = [], compact = false, lockType = false, dark = false }) {
  const [type, setType] = useState(defaultType);
  const [f, setF] = useState(empty);
  const [state, setState] = useState({ loading: false, error: '', done: '' });

  // Allow /contact?type=COMPANY links to preselect a tab.
  useEffect(() => {
    if (lockType) return;
    const t = new URLSearchParams(window.location.search).get('type');
    if (TYPES.some((x) => x.key === t)) setType(t);
  }, [lockType]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setState({ loading: true, error: '', done: '' });
    try {
      const payload = { ...f, enquiryType: type, teamSize: f.teamSize || undefined };
      Object.keys(payload).forEach((k) => payload[k] === '' && delete payload[k]);
      const r = await api('/enquiries', { method: 'POST', body: payload });
      setState({ loading: false, error: '', done: r.message || 'Thank you! We will call you shortly.' });
      setF(empty);
    } catch (err) {
      setState({ loading: false, error: err.message, done: '' });
    }
  }

  const orgLabel = type === 'COLLEGE' ? 'College / University name' : 'Company name';
  const labelCls = dark ? 'mb-1 block text-sm font-medium text-slate-200' : 'label';

  if (state.done) {
    return (
      <div className="rounded-xl bg-emerald-50 p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-2xl text-white">✓</div>
        <p className="mt-3 font-semibold text-emerald-800">{state.done}</p>
        <button className="btn-outline mt-4" onClick={() => setState({ loading: false, error: '', done: '' })}>Send another enquiry</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {!lockType && (
        <div className={`grid grid-cols-3 gap-1 rounded-lg p-1 ${dark ? 'bg-white/10' : 'bg-slate-100'}`} role="tablist">
          {TYPES.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={type === t.key} onClick={() => setType(t.key)}
              className={`rounded-md px-2 py-2 text-center transition ${type === t.key ? 'bg-white text-neutral-950 shadow-sm' : dark ? 'text-slate-200 hover:text-white' : 'text-slate-600 hover:text-neutral-950'}`}>
              <span className="block text-sm font-semibold">{t.label}</span>
              {!compact && <span className="block text-[11px] opacity-70">{t.hint}</span>}
            </button>
          ))}
        </div>
      )}

      <div className={`grid gap-3 ${compact ? '' : 'sm:grid-cols-2'}`}>
        <div>
          <label className={labelCls} htmlFor="enq-name">{type === 'INDIVIDUAL' ? 'Full name' : 'Contact person'}</label>
          <input id="enq-name" className="input" required value={f.name} onChange={set('name')} autoComplete="name" />
        </div>
        <div>
          <label className={labelCls} htmlFor="enq-phone">Mobile / WhatsApp</label>
          <PhoneInput id="enq-phone" required value={f.phone} onChange={set('phone')} dark={dark} />
        </div>
        <div>
          <label className={labelCls} htmlFor="enq-email">Email</label>
          <input id="enq-email" className="input" required type="email" value={f.email} onChange={set('email')} autoComplete="email" />
        </div>
        {type === 'INDIVIDUAL' ? (
          <div>
            <label className={labelCls} htmlFor="enq-city">City</label>
            <input id="enq-city" className="input" value={f.city} onChange={set('city')} />
          </div>
        ) : (
          <div>
            <label className={labelCls} htmlFor="enq-org">{orgLabel}</label>
            <input id="enq-org" className="input" required value={f.organization} onChange={set('organization')} />
          </div>
        )}
        {type !== 'INDIVIDUAL' && !compact && (
          <>
            <div>
              <label className={labelCls} htmlFor="enq-des">Your designation</label>
              <input id="enq-des" className="input" value={f.designation} onChange={set('designation')} placeholder={type === 'COLLEGE' ? 'TPO, HOD, Principal...' : 'HR, L&D, CTO...'} />
            </div>
            <div>
              <label className={labelCls} htmlFor="enq-size">{type === 'COLLEGE' ? 'Number of students' : 'Number of employees to train'}</label>
              <input id="enq-size" className="input" type="number" min="1" value={f.teamSize} onChange={set('teamSize')} />
            </div>
          </>
        )}
        <div className={compact ? '' : 'sm:col-span-2'}>
          <label className={labelCls} htmlFor="enq-course">Interested in</label>
          <select id="enq-course" className="input" value={f.courseInterest} onChange={set('courseInterest')}>
            <option value="">Select a course or topic</option>
            {courses.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value="Custom program">Custom program</option>
            <option value="Not sure yet">Not sure yet, need guidance</option>
          </select>
        </div>
        {!compact && (
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="enq-msg">Message (optional)</label>
            <textarea id="enq-msg" className="input" rows={3} value={f.message} onChange={set('message')}
              placeholder={type === 'INDIVIDUAL' ? 'Tell us about your background and goals' : 'Topics, preferred dates, on-site or at our centre...'} />
          </div>
        )}
        {/* honeypot field for bots */}
        <input type="text" name="website" value={f.website} onChange={set('website')} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      </div>

      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={state.loading} data-loading={state.loading || undefined} className="btn-primary w-full py-3">
        {state.loading ? 'Sending...' : type === 'INDIVIDUAL' ? 'Get free counselling' : 'Request a training proposal'}
      </button>
      <p className={`text-center text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Our team will call you within one working day.</p>
    </form>
  );
}
