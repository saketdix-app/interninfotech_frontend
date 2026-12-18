'use client';
import { useState } from 'react';

// Country code picker + number. India first; the rest are where our students and clients most often are.
export const COUNTRIES = [
  { code: '+91', iso: 'IN', name: 'India', min: 10, max: 10 },
  { code: '+971', iso: 'AE', name: 'UAE', min: 8, max: 9 },
  { code: '+1', iso: 'US', name: 'USA / Canada', min: 10, max: 10 },
  { code: '+44', iso: 'GB', name: 'United Kingdom', min: 9, max: 10 },
  { code: '+61', iso: 'AU', name: 'Australia', min: 9, max: 9 },
  { code: '+65', iso: 'SG', name: 'Singapore', min: 8, max: 8 },
  { code: '+966', iso: 'SA', name: 'Saudi Arabia', min: 9, max: 9 },
  { code: '+974', iso: 'QA', name: 'Qatar', min: 8, max: 8 },
  { code: '+49', iso: 'DE', name: 'Germany', min: 7, max: 11 },
  { code: '+977', iso: 'NP', name: 'Nepal', min: 8, max: 10 },
];

// "+91 98260 64440", "919826064440" or "9826064440" -> { code: '+91', number: '9826064440' }
export function splitPhone(value = '') {
  const v = String(value).trim();
  if (v.startsWith('+')) {
    const c = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length).find((x) => v.replace(/\s/g, '').startsWith(x.code));
    if (c) return { code: c.code, number: v.replace(/\s/g, '').slice(c.code.length).replace(/\D/g, '') };
    return { code: '+91', number: v.replace(/\D/g, '') };
  }
  const d = v.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return { code: '+91', number: d.slice(2) };
  return { code: '+91', number: d };
}

// Drop-in replacement for <input type="tel">: calls onChange({ target: { value: '+91 9826064440' } }).
export default function PhoneInput({ id, value, onChange, required, className = '', dark = false }) {
  const parts = splitPhone(value);
  // The code comes from the value once a number is typed; before that, from the picker.
  const [picked, setPicked] = useState(parts.code);
  const code = parts.number ? parts.code : picked;
  const country = COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
  const emit = (c, n) => onChange({ target: { value: n ? `${c} ${n}` : '' } });
  const pattern = country.min === country.max ? `\\d{${country.min}}` : `\\d{${country.min},${country.max}}`;
  return (
    <div className={`flex rounded-md focus-within:ring-2 focus-within:ring-brand-100 ${className}`}>
      <select aria-label="Country code" value={code} onChange={(e) => { setPicked(e.target.value); emit(e.target.value, parts.number); }}
        className={`input w-[5.5rem] shrink-0 rounded-r-none border-r-0 pr-1 ${dark ? '' : 'bg-slate-50'}`}>
        {COUNTRIES.map((c) => <option key={c.iso} value={c.code}>{c.iso} {c.code}</option>)}
      </select>
      <input id={id} className="input rounded-l-none" type="tel" inputMode="numeric" autoComplete="tel-national" required={required}
        value={parts.number} pattern={pattern} title={`${country.name} numbers have ${country.min === country.max ? country.min : `${country.min} to ${country.max}`} digits`}
        placeholder={code === '+91' ? '98260 64440' : 'Phone number'}
        onChange={(e) => emit(code, e.target.value.replace(/\D/g, '').slice(0, country.max))} />
    </div>
  );
}
