'use client';
import Link from 'next/link';
import { useAuth, hasRole } from '@/lib/auth';
import { inr } from '@/lib/api';
import { useApi, PageHeader, Stat, Loading, Alert, withUser } from '@/components/portal/ui';
import Insights from '@/components/portal/Insights';

function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useApi('/admin/dashboard');
  if (loading) return <Loading />;
  const canLeads = hasRole(user, 'ADMIN', 'SALES', 'MARKETING');
  const canFees = hasRole(user, 'ADMIN', 'ACCOUNTS');
  const insights = canLeads || canFees;
  return (
    <>
      <PageHeader title="Dashboard" subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} />
      <Alert>{error}</Alert>
      {data?.pendingApprovals > 0 && (
        <Link href="/portal/users" className="mb-6 block"><Alert tone="warn">{data.pendingApprovals} staff sign-up(s) waiting for your approval. Review now →</Alert></Link>
      )}
      <div className="space-y-8">
        {insights && <Insights canLeads={canLeads} canFees={canFees} isAdmin={hasRole(user, 'ADMIN')} />}
        {data?.student && (
          <section>
            {data.student.enrollmentNo && (
              <p className="mb-4 text-sm text-slate-500">Enrollment no. <span className="font-mono font-bold text-brand-700">{data.student.enrollmentNo}</span></p>
            )}
            {data.student.upcomingInterviews > 0 && (
              <Link href="/portal/my-interviews" className="mb-4 block"><Alert tone="success">You have {data.student.upcomingInterviews} interview{data.student.upcomingInterviews > 1 ? 's' : ''} coming up. Open My interviews →</Alert></Link>
            )}
            {data.student.openExams > 0 && (
              <Link href="/portal/my-exams" className="mb-4 block"><Alert tone="warn">You have {data.student.openExams} exam{data.student.openExams > 1 ? 's' : ''} coming up or open now. Open My exams →</Alert></Link>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="My batches" value={data.student.batches} />
              <Stat label="Study materials" value={data.student.contents} tone="navy" />
              <Stat label="Fees paid" value={inr(data.student.feePaid)} tone="green" />
              <Stat label="Balance due" value={inr(data.student.feeBalance)} tone={data.student.feeBalance > 0 ? 'amber' : 'green'} />
            </div>
            {data.student.courses?.length > 0 && (
              <div className="mt-6">
                <h2 className="mb-3 text-lg font-bold text-neutral-950">My courses</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {data.student.courses.map((c) => (
                    <div key={c.id} className="card p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-neutral-950">{c.title}</h3>
                        <span className={`badge ${c.balance > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{c.balance > 0 ? `${inr(c.balance)} due` : 'Fees paid'}</span>
                      </div>
                      <ul className="mt-3 space-y-1 text-sm text-slate-600">
                        {c.batches.map((b) => <li key={b.name}>Batch <span className="font-medium text-neutral-950">{b.name}</span>{b.timing ? ` · ${b.timing}` : ''}</li>)}
                        {!c.batches.length && <li className="text-slate-400">Your batch will be assigned soon.</li>}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/portal/learn" className="btn-primary">Open my study material</Link>
              <Link href="/portal/my-exams" className="btn-outline">My exams</Link>
              <Link href="/portal/my-interviews" className="btn-outline">My interviews</Link>
              <Link href="/portal/fees" className="btn-outline">View fees & receipts</Link>
              <Link href="/portal/settings" className="btn-outline">Update my details</Link>
            </div>
          </section>
        )}
        {data?.leads && !canLeads && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">{hasRole(user, 'TELECALLER', 'COUNSELLOR') && !hasRole(user, 'ADMIN', 'SALES', 'MARKETING') ? 'My leads' : 'Leads'}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Stat label="Total" value={data.leads.total} tone="navy" />
              <Stat label="New this month" value={data.leads.newThisMonth} />
              <Stat label="Open" value={data.leads.open} tone="amber" />
              <Stat label="Enrolled" value={data.leads.enrolled} tone="green" />
              <Link href="/portal/leads?due=1"><Stat label="Follow-ups due" value={data.leads.dueFollowUps} tone={data.leads.dueFollowUps ? 'red' : 'green'} hint="Click to view" /></Link>
            </div>
          </section>
        )}
        {data?.fees && !canFees && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Fees</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Stat label="Students" value={data.fees.students} tone="navy" />
              <Stat label="Collected (all time)" value={inr(data.fees.collected)} tone="green" />
              <Stat label="Collected this month" value={inr(data.fees.collectedThisMonth)} tone="green" />
              <Stat label="Outstanding" value={inr(data.fees.outstanding)} tone="amber" />
              <Stat label="Payments to verify" value={data.fees.pendingPayments} tone={data.fees.pendingPayments ? 'red' : 'green'} />
            </div>
          </section>
        )}
        {data?.exams && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Exams</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link href="/portal/exams"><Stat label="Scheduled" value={data.exams.upcoming} hint="Open exams" /></Link>
              <Stat label="Drafts" value={data.exams.drafts} tone="navy" />
              <Stat label="Papers submitted" value={data.exams.submitted} tone="navy" />
              <Stat label="Certificates issued" value={data.exams.passed} tone="green" />
            </div>
          </section>
        )}
        {data?.placements && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Placements</h2>
            {data.placements.awaitingResult > 0 && (
              <Link href="/portal/placements?tab=interviews&status=SCHEDULED" className="mb-4 block"><Alert tone="warn">{data.placements.awaitingResult} interview{data.placements.awaitingResult > 1 ? 's have' : ' has'} taken place and need{data.placements.awaitingResult > 1 ? '' : 's'} a result. Mark selected or rejected →</Alert></Link>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link href="/portal/placements"><Stat label="Ready for placement" value={data.placements.ready} hint={`${data.placements.certified} certified in all`} /></Link>
              <Link href="/portal/placements?tab=interviews&status=SCHEDULED"><Stat label="Upcoming interviews" value={data.placements.upcoming} tone="navy" /></Link>
              <Stat label="Students placed" value={data.placements.placed} tone="green" hint={`${data.placements.selected} selection${data.placements.selected === 1 ? '' : 's'}`} />
              <Stat label="Not selected" value={data.placements.rejected} tone="amber" />
            </div>
          </section>
        )}
        {data?.teaching && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Teaching</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Active batches" value={data.teaching.batches} />
              <Stat label="Students in batches" value={data.teaching.students} tone="navy" />
              <Stat label="Materials uploaded" value={data.teaching.contents} tone="green" />
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export default withUser(Dashboard);
