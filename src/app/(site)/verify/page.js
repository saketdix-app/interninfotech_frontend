import VerifyCertificate from './VerifyCertificate';

export const metadata = { title: 'Verify a certificate', description: 'Check that an INTERNINFOTECH certificate is genuine by entering its certificate code.', alternates: { canonical: '/verify' } };

export default function VerifyPage() {
  return <VerifyCertificate />;
}
