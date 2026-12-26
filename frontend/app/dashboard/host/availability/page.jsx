'use client';

import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { LoadingSpinner } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import {
  createAvailabilityException,
  deleteAvailabilityException,
  fetchMyAvailability,
  updateMyAvailability,
} from '../../../../services/availabilityService';

const DAYS = [
  { id: 0, label: 'Sunday' },
  { id: 1, label: 'Monday' },
  { id: 2, label: 'Tuesday' },
  { id: 3, label: 'Wednesday' },
  { id: 4, label: 'Thursday' },
  { id: 5, label: 'Friday' },
  { id: 6, label: 'Saturday' },
];

export default function HostAvailabilityPage() {
  const toast = useToast();
  const [windows, setWindows] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [excForm, setExcForm] = useState({
    exception_date: '',
    reason: '',
    is_unavailable: true,
  });

  const load = () => {
    setLoading(true);
    fetchMyAvailability()
      .then((data) => {
        const mapped = DAYS.map((day) => {
          const existing = data.weekly_windows?.find((w) => w.day_of_week === day.id);
          return existing
            ? {
                day_of_week: day.id,
                start_time: String(existing.start_time).slice(0, 5),
                end_time: String(existing.end_time).slice(0, 5),
                is_active: existing.is_active,
              }
            : {
                day_of_week: day.id,
                start_time: '09:00',
                end_time: '17:00',
                is_active: false,
              };
        });
        setWindows(mapped);
        setExceptions(data.exceptions || []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateDay = (dayId, patch) => {
    setWindows((prev) => prev.map((w) => (w.day_of_week === dayId ? { ...w, ...patch } : w)));
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    try {
      const payload = windows
        .filter((w) => w.is_active)
        .map((w) => ({
          day_of_week: w.day_of_week,
          start_time: w.start_time,
          end_time: w.end_time,
          is_active: true,
        }));
      await updateMyAvailability(payload);
      toast.success('Weekly availability saved.');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddException = async (e) => {
    e.preventDefault();
    try {
      await createAvailabilityException(excForm);
      toast.success('Blocked date added.');
      setExcForm({ exception_date: '', reason: '', is_unavailable: true });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveException = async (id) => {
    try {
      await deleteAvailabilityException(id);
      toast.success('Blocked date removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['host', 'admin']}
      title="Availability Management"
      subtitle="Configure your recurring weekly hours and block unavailable dates."
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-900">Weekly schedule</h2>
              <Button size="sm" onClick={handleSaveSchedule} disabled={saving}>
                {saving ? 'Saving...' : 'Save Schedule'}
              </Button>
            </div>
            <div className="divide-y divide-zinc-100">
              {DAYS.map((day) => {
                const w = windows.find((x) => x.day_of_week === day.id);
                if (!w) return null;
                return (
                  <div key={day.id} className="py-3 flex flex-wrap items-center gap-4">
                    <label className="w-32 flex items-center gap-2 text-sm font-medium text-zinc-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={w.is_active}
                        onChange={(e) => updateDay(day.id, { is_active: e.target.checked })}
                        className="rounded border-zinc-300"
                      />
                      {day.label}
                    </label>
                    {w.is_active ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={w.start_time}
                          onChange={(e) => updateDay(day.id, { start_time: e.target.value })}
                          className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm"
                        />
                        <span className="text-zinc-400 text-sm">to</span>
                        <input
                          type="time"
                          value={w.end_time}
                          onChange={(e) => updateDay(day.id, { end_time: e.target.value })}
                          className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-400">Unavailable</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
            <h2 className="text-base font-semibold text-zinc-900">Blocked dates</h2>
            <form onSubmit={handleAddException} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Date</label>
                <input
                  required
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={excForm.exception_date}
                  onChange={(e) => setExcForm({ ...excForm, exception_date: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Reason (optional)</label>
                <input
                  type="text"
                  value={excForm.reason}
                  onChange={(e) => setExcForm({ ...excForm, reason: e.target.value })}
                  placeholder="e.g. PTO, holiday, offsite"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary" className="w-full">
                <Plus className="h-3.5 w-3.5" /> Block Date
              </Button>
            </form>

            <div className="pt-4 border-t border-zinc-100 space-y-2">
              {exceptions.length === 0 ? (
                <p className="text-xs text-zinc-400">No upcoming blocked dates.</p>
              ) : (
                exceptions.map((exc) => (
                  <div key={exc.id} className="flex items-center justify-between text-sm bg-zinc-50 rounded-lg px-3 py-2">
                    <div>
                      <p className="font-medium text-zinc-900">
                        {String(exc.exception_date).slice(0, 10)}
                      </p>
                      {exc.reason && <p className="text-xs text-zinc-500">{exc.reason}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveException(exc.id)}
                      className="text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
