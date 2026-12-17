'use client';
import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import VerifyCertificate from '../VerifyCertificate';

function FromUrl() {
  const { code } = useParams();
  const c = decodeURIComponent(String(code || '')).toUpperCase();
  return <VerifyCertificate key={c} code={c} />;
}

export default function VerifyCodePage() {
  return <Suspense fallback={<VerifyCertificate />}><FromUrl /></Suspense>;
}
