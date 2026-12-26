'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { History } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Button } from '../../../../components/Button';
import { LoadingSpinner, EmptyState } from '../../../../components/Feedback';
import { fetchBookings } from '../../../../services/bookingService';

export default function CustomerHistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings({ scope: 'previous' })
      .then((res) => setBookings(res.items))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      allowedRoles={['customer']}
      title="Previous Meetings"
      subtitle="Review past and cancelled product demonstration bookings."
    >
      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <EmptyState icon={History} title="No previous meetings" description="Completed or cancelled meetings will appear here." />
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Host</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-50/50">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{b.reference_code}</td>
                  <td className="px-4 py-3 font-medium text-zinc-900">{b.product_name}</td>
                  <td className="px-4 py-3 text-zinc-600">{b.host_name}</td>
                  <td className="px-4 py-3 text-zinc-600">{new Date(b.start_time).toLocaleString()}</td>
                  <td className="px-4 py-3 text-zinc-600">{b.duration_minutes} min</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/dashboard/customer/bookings/${b.id}`}>
                      <Button variant="ghost" size="sm">View</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
