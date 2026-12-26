'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, ArrowRight } from 'lucide-react';
import { DashboardShell } from '../../../components/DashboardShell';
import { Button } from '../../../components/Button';
import { StatusBadge } from '../../../components/StatusBadge';
import { LoadingSpinner, EmptyState } from '../../../components/Feedback';
import { fetchHostOverview } from '../../../services/hostService';
import { useAuth } from '../../../hooks/useAuth';

export default function HostOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHostOverview()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const todayMeetings = data?.today_meetings || [];

  return (
    <DashboardShell
      allowedRoles={['host', 'admin']}
      title={`Host Workspace — ${user?.full_name || ''}`}
      subtitle="Monitor today's schedule, control live meetings, and manage availability."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "Today's meetings", value: stats.today_count ?? 0 },
              { label: 'Upcoming', value: stats.upcoming_count ?? 0 },
              { label: 'In progress', value: stats.in_progress_count ?? 0 },
              { label: 'Completed', value: stats.completed_count ?? 0 },
              { label: 'Customers', value: stats.total_customers ?? 0 },
            ].map((card) => (
              <div key={card.label} className="bg-white rounded-xl border border-zinc-200 p-5">
                <p className="text-xs font-medium text-zinc-500">{card.label}</p>
                <p className="text-2xl font-semibold text-zinc-900 mt-1">{card.value}</p>
              </div>
            ))}
          </div>

          <section className="bg-white rounded-xl border border-zinc-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-900">Today&apos;s meetings</h2>
              <Link href="/dashboard/host/meetings" className="text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-1">
                Open meeting controls <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {todayMeetings.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No meetings scheduled today"
                description="View all upcoming meetings or adjust your weekly availability."
                action={<Link href="/dashboard/host/meetings"><Button size="sm" variant="secondary">View All Meetings</Button></Link>}
              />
            ) : (
              <div className="divide-y divide-zinc-100">
                {todayMeetings.map((m) => (
                  <div key={m.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-zinc-900">{m.product_name}</span>
                        <StatusBadge status={m.status} />
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {new Date(m.start_time).toLocaleTimeString()} – {new Date(m.end_time).toLocaleTimeString()} ({m.duration_minutes} min) · {m.customer_name}
                      </p>
                    </div>
                    <Link href="/dashboard/host/meetings">
                      <Button size="sm" variant="secondary">Manage</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
