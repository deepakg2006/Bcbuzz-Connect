'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/DashboardShell';
import { StatusBadge } from '../../../components/StatusBadge';
import { LoadingSpinner } from '../../../components/Feedback';
import { fetchAdminStats } from '../../../services/adminService';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminStats()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {};

  return (
    <DashboardShell
      allowedRoles={['admin']}
      title="Platform Overview"
      subtitle="Monitor bookings, products, hosts, customers, and integration statuses."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Customers', value: s.total_customers ?? 0 },
              { label: 'Active Hosts', value: s.total_hosts ?? 0 },
              { label: 'Active Products', value: s.active_products ?? 0 },
              { label: 'Total Bookings', value: s.total_bookings ?? 0 },
              { label: 'Upcoming', value: s.upcoming_bookings ?? 0 },
              { label: 'Live Now', value: s.live_meetings ?? 0 },
              { label: 'Completed', value: s.completed_bookings ?? 0 },
              { label: 'Cancelled', value: s.cancelled_bookings ?? 0 },
            ].map((item) => (
              <div key={item.label} className="bg-white rounded-xl border border-zinc-200 p-5">
                <p className="text-xs font-medium text-zinc-500">{item.label}</p>
                <p className="text-2xl font-semibold text-zinc-900 mt-1">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-xl border border-zinc-200 p-6">
              <h2 className="text-base font-semibold text-zinc-900 mb-4">Bookings by Product</h2>
              <div className="space-y-3">
                {(data?.bookings_by_product || []).map((row) => (
                  <div key={row.name} className="flex items-center justify-between text-sm">
                    <span className="text-zinc-700 font-medium">{row.name}</span>
                    <span className="font-mono text-zinc-900 bg-zinc-100 px-2.5 py-0.5 rounded">
                      {row.booking_count}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-xl border border-zinc-200 p-6">
              <h2 className="text-base font-semibold text-zinc-900 mb-4">Integration Status</h2>
              <div className="space-y-3 text-sm">
                {(data?.providers || []).map((p) => (
                  <div key={p.provider} className="flex items-center justify-between">
                    <span className="text-zinc-700 capitalize">{p.provider.replace('_', ' ')}</span>
                    <StatusBadge status={p.configured ? 'active' : 'inactive'} />
                  </div>
                ))}
                <div className="flex items-center justify-between pt-3 border-t border-zinc-100">
                  <span className="text-zinc-700">Email SMTP</span>
                  <span className="text-xs font-medium text-zinc-600">
                    {data?.email_smtp_configured ? 'Configured (SMTP)' : 'Dev Log Mode'}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
