'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { LoadingSpinner } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import { fetchSystemSettings, updateSystemSettings } from '../../../../services/adminService';

export default function AdminSettingsPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSystemSettings()
      .then((data) => {
        setRows(data);
        const map = {};
        data.forEach((r) => {
          map[r.key] = typeof r.value === 'object' ? JSON.stringify(r.value) : String(r.value);
        });
        setValues(map);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsed = {};
      rows.forEach((r) => {
        const raw = values[r.key];
        if (raw === 'true') parsed[r.key] = true;
        else if (raw === 'false') parsed[r.key] = false;
        else if (!Number.isNaN(Number(raw)) && raw !== '') parsed[r.key] = Number(raw);
        else parsed[r.key] = raw;
      });
      await updateSystemSettings(parsed);
      toast.success('System settings updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['admin']}
      title="Platform Settings"
      subtitle="Configure global booking rules, default durations, buffer times, and providers."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="max-w-2xl bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
          {rows.map((r) => (
            <div key={r.key} className="space-y-1">
              <label className="block text-sm font-medium text-zinc-900 font-mono">{r.key}</label>
              {r.description && <p className="text-xs text-zinc-500">{r.description}</p>}
              <input
                type="text"
                value={values[r.key] ?? ''}
                onChange={(e) => setValues({ ...values, [r.key]: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </form>
      )}
    </DashboardShell>
  );
}
