'use client';

import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { LoadingSpinner, EmptyState } from '../../../../components/Feedback';
import { fetchHostCustomers } from '../../../../services/hostService';

export default function HostCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHostCustomers()
      .then(setCustomers)
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      allowedRoles={['host', 'admin']}
      title="Customers"
      subtitle="Directory of customers who have booked meetings with you."
    >
      {loading ? (
        <LoadingSpinner />
      ) : customers.length === 0 ? (
        <EmptyState icon={Users} title="No customers yet" description="Customers who book demos with you will appear here." />
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Meetings</th>
                <th className="px-4 py-3 font-medium">Last Meeting</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium text-zinc-900">{c.full_name}</td>
                  <td className="px-4 py-3 text-zinc-600">{c.email}</td>
                  <td className="px-4 py-3 text-zinc-600">{c.company || '—'}</td>
                  <td className="px-4 py-3 text-zinc-600">{c.total_meetings}</td>
                  <td className="px-4 py-3 text-zinc-600">
                    {c.last_meeting_at ? new Date(c.last_meeting_at).toLocaleDateString() : '—'}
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
