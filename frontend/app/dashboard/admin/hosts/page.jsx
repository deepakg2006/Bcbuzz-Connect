'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Modal } from '../../../../components/Modal';
import { LoadingSpinner } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import {
  assignHostProducts,
  createHost,
  fetchAdminHosts,
  updateUserStatus,
} from '../../../../services/adminService';
import { fetchProducts } from '../../../../services/productService';

export default function AdminHostsPage() {
  const toast = useToast();
  const [hosts, setHosts] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newHost, setNewHost] = useState({
    full_name: '',
    email: '',
    password: '',
    job_title: '',
    timezone: 'UTC',
    product_ids: [],
  });
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([fetchAdminHosts(), fetchProducts(true)])
      .then(([h, p]) => {
        setHosts(h);
        setProducts(p);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await createHost(newHost);
      toast.success('Host created successfully.');
      setCreateOpen(false);
      setNewHost({ full_name: '', email: '', password: '', job_title: '', timezone: 'UTC', product_ids: [] });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    setBusy(true);
    try {
      await assignHostProducts(assignTarget.id, selectedProducts);
      toast.success('Host product assignments updated.');
      setAssignTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (h) => {
    try {
      await updateUserStatus(h.id, !h.is_active);
      toast.success(`${h.full_name} is now ${!h.is_active ? 'active' : 'inactive'}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['admin']}
      title="Hosts"
      subtitle="Create specialist hosts and assign them to products."
    >
      <div className="flex justify-end mb-4">
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Add Host
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Host</th>
                <th className="px-4 py-3 font-medium">Assigned Products</th>
                <th className="px-4 py-3 font-medium">Bookings</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {hosts.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{h.full_name}</p>
                    <p className="text-xs text-zinc-500">{h.email} · {h.job_title || 'Specialist'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {h.products?.length ? (
                        h.products.map((p) => (
                          <span key={p.id} className="text-xs bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded">
                            {p.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-zinc-400">None</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{h.total_bookings}</td>
                  <td className="px-4 py-3"><StatusBadge status={h.is_active ? 'active' : 'inactive'} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setAssignTarget(h);
                        setSelectedProducts((h.products || []).map((p) => p.id));
                      }}
                    >
                      Assign Products
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => toggleStatus(h)}>
                      {h.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add New Host">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Full name *</label>
              <input
                required
                type="text"
                value={newHost.full_name}
                onChange={(e) => setNewHost({ ...newHost, full_name: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Job title</label>
              <input
                type="text"
                value={newHost.job_title}
                onChange={(e) => setNewHost({ ...newHost, job_title: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Email *</label>
            <input
              required
              type="email"
              value={newHost.email}
              onChange={(e) => setNewHost({ ...newHost, email: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Temporary Password * (min 8 chars)</label>
            <input
              required
              minLength={8}
              type="password"
              value={newHost.password}
              onChange={(e) => setNewHost({ ...newHost, password: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-700 mb-2">Assign products</p>
            <div className="space-y-1.5">
              {products.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    checked={newHost.product_ids.includes(p.id)}
                    onChange={(e) =>
                      setNewHost((prev) => ({
                        ...prev,
                        product_ids: e.target.checked
                          ? [...prev.product_ids, p.id]
                          : prev.product_ids.filter((id) => id !== p.id),
                      }))
                    }
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create Host'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign products — ${assignTarget?.full_name || ''}`}
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div className="space-y-2">
            {products.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm text-zinc-800">
                <input
                  type="checkbox"
                  checked={selectedProducts.includes(p.id)}
                  onChange={(e) =>
                    setSelectedProducts((prev) =>
                      e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                    )
                  }
                />
                {p.name}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAssignTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save Assignments'}</Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
