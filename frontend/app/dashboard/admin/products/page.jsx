'use client';

import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Modal } from '../../../../components/Modal';
import { LoadingSpinner } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import { fetchProducts, updateProduct } from '../../../../services/productService';

export default function AdminProductsPage() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    fetchProducts(true)
      .then(setProducts)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await updateProduct(editing.id, {
        name: editing.name,
        tagline: editing.tagline,
        description: editing.description,
        default_duration_minutes: Number(editing.default_duration_minutes),
        buffer_minutes: Number(editing.buffer_minutes),
        is_active: editing.is_active,
      });
      toast.success('Product updated.');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['admin']}
      title="Products"
      subtitle="Manage the company's product catalog, demo durations, and buffer times."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-zinc-200 p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <StatusBadge status={p.is_active ? 'active' : 'inactive'} />
                <Button size="sm" variant="ghost" onClick={() => setEditing({ ...p })}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
              </div>
              <h3 className="text-lg font-semibold text-zinc-900">{p.name}</h3>
              <p className="text-xs text-zinc-500">{p.tagline}</p>
              <div className="text-xs text-zinc-600 pt-2 border-t border-zinc-100 space-y-1">
                <p>Default duration: <span className="font-medium">{p.default_duration_minutes} min</span></p>
                <p>Buffer time: <span className="font-medium">{p.buffer_minutes} min</span></p>
                <p>Assigned hosts: <span className="font-medium">{p.hosts?.length || 0}</span></p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Product">
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Name</label>
              <input
                required
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Tagline</label>
              <input
                type="text"
                value={editing.tagline || ''}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Duration (min)</label>
                <input
                  required
                  type="number"
                  min={15}
                  max={240}
                  value={editing.default_duration_minutes}
                  onChange={(e) => setEditing({ ...editing, default_duration_minutes: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Buffer (min)</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={120}
                  value={editing.buffer_minutes}
                  onChange={(e) => setEditing({ ...editing, buffer_minutes: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              Product is active and bookable
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardShell>
  );
}
