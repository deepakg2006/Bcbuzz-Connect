'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { StatusBadge } from '../../../../components/StatusBadge';
import { LoadingSpinner } from '../../../../components/Feedback';
import { fetchAdminBookings } from '../../../../services/adminService';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchAdminBookings(statusFilter)
      .then(setBookings)
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <DashboardShell
      allowedRoles={['admin']}
      title="All Bookings"
      subtitle="Platform-wide view of scheduled, live, completed, and cancelled meetings."
    >
      <div className="mb-4 flex items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Host</th>
                <th className="px-4 py-3 font-medium">Start Time</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{b.reference_code}</td>
                  <td className="px-4 py-3 font-medium text-zinc-900">{b.product_name}</td>
                  <td className="px-4 py-3 text-zinc-600">{b.customer_name}</td>
                  <td className="px-4 py-3 text-zinc-600">{b.host_name}</td>
                  <td className="px-4 py-3 text-zinc-600">{new Date(b.start_time).toLocaleString()}</td>
                  <td className="px-4 py-3 text-zinc-600">{b.duration_minutes} min</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
