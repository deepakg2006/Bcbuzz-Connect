'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { StatusBadge } from '../../../../components/StatusBadge';
import { LoadingSpinner } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import { fetchAdminCustomers, updateUserStatus } from '../../../../services/adminService';

export default function AdminCustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetchAdminCustomers()
      .then(setCustomers)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleStatus = async (c) => {
    try {
      await updateUserStatus(c.id, !c.is_active);
      toast.success(`Updated status for ${c.full_name}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['admin']}
      title="Customers"
      subtitle="View registered customers and manage account status."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Bookings</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{c.full_name}</p>
                    <p className="text-xs text-zinc-500">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{c.company || '—'}</td>
                  <td className="px-4 py-3 text-zinc-600">{c.total_bookings}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.is_active ? 'active' : 'inactive'} /></td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => toggleStatus(c)}>
                      {c.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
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
