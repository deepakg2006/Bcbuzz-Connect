'use client';

import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { StatusBadge } from '../../../../components/StatusBadge';
import { LoadingSpinner, EmptyState } from '../../../../components/Feedback';
import { fetchBookings } from '../../../../services/bookingService';

export default function HostCalendarPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings({ limit: 100 })
      .then((res) => setBookings(res.items.filter((b) => b.status !== 'cancelled')))
      .finally(() => setLoading(false));
  }, []);

  // Group meetings by YYYY-MM-DD
  const grouped = bookings.reduce((acc, b) => {
    const key = new Date(b.start_time).toISOString().slice(0, 10);
    if (!acc[key]) acc[key] = [];
    acc[key].push(b);
    return acc;
  }, {});

  const dates = Object.keys(grouped).sort();

  return (
    <DashboardShell
      allowedRoles={['host', 'admin']}
      title="Meeting Calendar"
      subtitle="Chronological agenda of your confirmed, live, and completed meetings."
    >
      {loading ? (
        <LoadingSpinner />
      ) : dates.length === 0 ? (
        <EmptyState icon={Calendar} title="Calendar is empty" description="Upcoming booked meetings will appear here by date." />
      ) : (
        <div className="space-y-6">
          {dates.map((dateStr) => (
            <section key={dateStr} className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
              <div className="bg-zinc-50 border-b border-zinc-200 px-5 py-2.5 text-sm font-semibold text-zinc-900">
                {new Date(`${dateStr}T12:00:00Z`).toLocaleDateString(undefined, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
              <div className="divide-y divide-zinc-100">
                {grouped[dateStr].map((b) => (
                  <div key={b.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start gap-4">
                      <div className="text-xs font-mono text-zinc-600 pt-0.5 w-28 shrink-0">
                        {new Date(b.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                        {new Date(b.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-900">{b.product_name}</p>
                        <p className="text-xs text-zinc-500">
                          {b.customer_name} {b.customer_company ? `(${b.customer_company})` : ''} · {b.duration_minutes} min
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
