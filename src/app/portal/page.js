'use client';
import Link from 'next/link';
import { useAuth, hasRole, rolesOf } from '@/lib/auth';
import { inr } from '@/lib/api';
import { useApi, PageHeader, Stat, Loading, Alert, withUser } from '@/components/portal/ui';
import Insights from '@/components/portal/Insights';
import StudentToday from '@/components/portal/StudentToday';

function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading } = useApi('/admin/dashboard');
  if (loading) return <Loading />;
  const canLeads = hasRole(user, 'ADMIN', 'SALES', 'MARKETING');
  const canFees = hasRole(user, 'ADMIN', 'ACCOUNTS');
  const insights = canLeads || canFees;
  const studentOnly = rolesOf(user).every((r) => r === 'STUDENT');
  return (
    <>
      {!studentOnly && <PageHeader title="Dashboard" subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })} />}
      <Alert>{error}</Alert>
      {data?.pendingApprovals > 0 && (
        <Link href="/portal/users" className="mb-6 block"><Alert tone="warn">{data.pendingApprovals} staff sign-up(s) waiting for your approval. Review now →</Alert></Link>
      )}
      <div className="space-y-8">
        {insights && <Insights canLeads={canLeads} canFees={canFees} isAdmin={hasRole(user, 'ADMIN')} />}
        {data?.student && <StudentToday s={data.student} user={user} />}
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
