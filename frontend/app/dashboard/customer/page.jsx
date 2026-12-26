'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Clock, History } from 'lucide-react';
import { DashboardShell } from '../../../components/DashboardShell';
import { Button } from '../../../components/Button';
import { StatusBadge } from '../../../components/StatusBadge';
import { LoadingSpinner, EmptyState } from '../../../components/Feedback';
import { useAuth } from '../../../hooks/useAuth';
import { fetchBookings } from '../../../services/bookingService';

export default function CustomerOverviewPage() {
  const { user } = useAuth();
  const [upcoming, setUpcoming] = useState([]);
  const [previous, setPrevious] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetchBookings({ scope: 'upcoming', limit: 5 }),
      fetchBookings({ scope: 'previous', limit: 5 }),
    ])
      .then(([u, p]) => {
        setUpcoming(u.items);
        setPrevious(p.items);
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <DashboardShell
      allowedRoles={['customer']}
      title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Customer'}`}
      subtitle="Manage your scheduled product demonstrations and account profile."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-zinc-200 p-5">
              <p className="text-xs text-zinc-500 font-medium">Upcoming meetings</p>
              <p className="text-2xl font-semibold text-zinc-900 mt-1">{upcoming.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-zinc-200 p-5">
              <p className="text-xs text-zinc-500 font-medium">Previous meetings</p>
              <p className="text-2xl font-semibold text-zinc-900 mt-1">{previous.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-zinc-200 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 font-medium">Need another demo?</p>
                <p className="text-sm font-medium text-zinc-900 mt-1">Browse 3 products</p>
              </div>
              <Link href="/book">
                <Button size="sm">Book</Button>
              </Link>
            </div>
          </div>

          <section className="bg-white rounded-xl border border-zinc-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-900">Upcoming meetings</h2>
              <Link href="/dashboard/customer/upcoming" className="text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No upcoming meetings"
                description="Schedule a live walkthrough with one of our product specialists."
                action={<Link href="/book"><Button size="sm">Book a Demo</Button></Link>}
              />
            ) : (
              <div className="divide-y divide-zinc-100">
                {upcoming.map((b) => (
                  <div key={b.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-zinc-900">{b.product_name}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2">
                        <Clock className="h-3 w-3" />
                        {new Date(b.start_time).toLocaleString()} · {b.duration_minutes} min · with {b.host_name}
                      </p>
                    </div>
                    <Link href={`/dashboard/customer/bookings/${b.id}`}>
                      <Button variant="secondary" size="sm">View details</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl border border-zinc-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-900">Recent history</h2>
              <Link href="/dashboard/customer/history" className="text-xs font-medium text-teal-700 hover:underline">
                View all
              </Link>
            </div>
            {previous.length === 0 ? (
              <EmptyState icon={History} title="No previous meetings yet" />
            ) : (
              <div className="divide-y divide-zinc-100">
                {previous.slice(0, 3).map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-medium text-zinc-900">{b.product_name}</span>
                      <span className="text-zinc-500 text-xs ml-2">{new Date(b.start_time).toLocaleDateString()}</span>
                    </div>
                    <StatusBadge status={b.status} />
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
