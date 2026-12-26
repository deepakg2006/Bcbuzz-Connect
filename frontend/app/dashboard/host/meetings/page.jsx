'use client';

import { useEffect, useState } from 'react';
import { Play, Square, Plus, Minus, CalendarClock, XCircle, History } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Modal } from '../../../../components/Modal';
import { LoadingSpinner, EmptyState } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import { cancelBooking, fetchBookings, rescheduleBooking } from '../../../../services/bookingService';
import {
  endMeeting,
  extendMeeting,
  fetchMeetingActivity,
  reduceMeeting,
  startMeeting,
} from '../../../../services/meetingService';

export default function HostMeetingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');

  const [extendTarget, setExtendTarget] = useState(null);
  const [extendMinutes, setExtendMinutes] = useState(15);
  const [extendReason, setExtendReason] = useState('');

  const [reduceTarget, setReduceTarget] = useState(null);
  const [reduceDuration, setReduceDuration] = useState(20);
  const [reduceReason, setReduceReason] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:00');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const [activityTarget, setActivityTarget] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    fetchBookings({ scope: filter === 'all' ? undefined : filter, limit: 100 })
      .then((res) => setBookings(res.items))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleStart = async (b) => {
    try {
      await startMeeting(b.id);
      toast.success(`Started meeting ${b.reference_code}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEnd = async (b) => {
    try {
      await endMeeting(b.id);
      toast.success(`Completed meeting ${b.reference_code}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExtend = async (e) => {
    e.preventDefault();
    if (!extendTarget) return;
    setBusy(true);
    try {
      await extendMeeting(extendTarget.id, {
        additional_minutes: Number(extendMinutes),
        reason: extendReason,
      });
      toast.success(`Extended meeting by +${extendMinutes} minutes.`);
      setExtendTarget(null);
      setExtendReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReduce = async (e) => {
    e.preventDefault();
    if (!reduceTarget) return;
    setBusy(true);
    try {
      await reduceMeeting(reduceTarget.id, {
        new_duration_minutes: Number(reduceDuration),
        reason: reduceReason,
      });
      toast.success(`Reduced meeting duration to ${reduceDuration} minutes.`);
      setReduceTarget(null);
      setReduceReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate) return;
    setBusy(true);
    try {
      const iso = new Date(`${rescheduleDate}T${rescheduleTime}:00`).toISOString();
      await rescheduleBooking(rescheduleTarget.id, { start_time: iso });
      toast.success('Meeting rescheduled.');
      setRescheduleTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await cancelBooking(cancelTarget.id, cancelReason);
      toast.success('Meeting cancelled.');
      setCancelTarget(null);
      setCancelReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openActivity = async (b) => {
    setActivityTarget(b);
    setActivityLogs([]);
    try {
      const logs = await fetchMeetingActivity(b.id);
      setActivityLogs(logs);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['host', 'admin']}
      title="Meetings & Host Controls"
      subtitle="Start, end, extend, reduce duration, reschedule, cancel, and inspect audit history."
    >
      <div className="flex items-center gap-2 mb-5">
        {['upcoming', 'previous', 'all'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors cursor-pointer ${
              filter === tab
                ? 'bg-zinc-900 text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <EmptyState title="No meetings found" description="No bookings match the selected filter." />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const active = ['confirmed', 'in_progress'].includes(b.status);
            return (
              <div key={b.id} className="bg-white rounded-xl border border-zinc-200 p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-zinc-400">{b.reference_code}</span>
                      <h3 className="text-base font-semibold text-zinc-900">{b.product_name}</h3>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-sm text-zinc-700">
                      Customer: <span className="font-medium">{b.customer_name}</span> ({b.customer_email})
                      {b.customer_company ? ` · ${b.customer_company}` : ''}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {new Date(b.start_time).toLocaleString()} — {new Date(b.end_time).toLocaleTimeString()} ·{' '}
                      <span className="font-medium text-zinc-800">{b.duration_minutes} minutes</span>
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => openActivity(b)}>
                    <History className="h-3.5 w-3.5" /> History
                  </Button>
                </div>

                {active && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-100">
                    {b.status === 'confirmed' && (
                      <Button size="sm" variant="accent" onClick={() => handleStart(b)}>
                        <Play className="h-3.5 w-3.5" /> Start Meeting
                      </Button>
                    )}
                    {b.status === 'in_progress' && (
                      <Button size="sm" variant="primary" onClick={() => handleEnd(b)}>
                        <Square className="h-3.5 w-3.5" /> End Meeting
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setExtendTarget(b);
                        setExtendMinutes(15);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Extend Meeting
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setReduceTarget(b);
                        setReduceDuration(Math.max(10, b.duration_minutes - 10));
                      }}
                    >
                      <Minus className="h-3.5 w-3.5" /> Reduce Duration
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setRescheduleTarget(b);
                        setRescheduleDate(new Date(b.start_time).toISOString().slice(0, 10));
                      }}
                    >
                      <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => setCancelTarget(b)}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Extend Modal */}
      <Modal
        open={Boolean(extendTarget)}
        onClose={() => setExtendTarget(null)}
        title="Extend Meeting"
        description={
          extendTarget
            ? `Current duration: ${extendTarget.duration_minutes} min. Backend validates conflicts with other confirmed meetings.`
            : ''
        }
      >
        <form onSubmit={handleExtend} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Additional minutes</label>
            <input
              required
              type="number"
              min={5}
              max={180}
              value={extendMinutes}
              onChange={(e) => setExtendMinutes(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Reason (optional)</label>
            <input
              type="text"
              value={extendReason}
              onChange={(e) => setExtendReason(e.target.value)}
              placeholder="e.g. Deep-dive Q&A requested by customer"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setExtendTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Validating...' : 'Extend Meeting'}</Button>
          </div>
        </form>
      </Modal>

      {/* Reduce Modal */}
      <Modal
        open={Boolean(reduceTarget)}
        onClose={() => setReduceTarget(null)}
        title="Reduce Meeting Duration"
        description={
          reduceTarget
            ? `Current duration: ${reduceTarget.duration_minutes} min. Availability is recalculated automatically.`
            : ''
        }
      >
        <form onSubmit={handleReduce} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">New total duration (minutes)</label>
            <input
              required
              type="number"
              min={5}
              max={reduceTarget ? reduceTarget.duration_minutes - 1 : 299}
              value={reduceDuration}
              onChange={(e) => setReduceDuration(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Reason (optional)</label>
            <input
              type="text"
              value={reduceReason}
              onChange={(e) => setReduceReason(e.target.value)}
              placeholder="e.g. Wrapping up early per customer request"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReduceTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Updating...' : 'Update Duration'}</Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Meeting"
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Date</label>
              <input
                required
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Time</label>
              <input
                required
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Reschedule'}</Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Meeting"
      >
        <form onSubmit={handleCancel} className="space-y-4">
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Cancellation reason..."
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>Back</Button>
            <Button type="submit" variant="danger" disabled={busy}>Cancel Meeting</Button>
          </div>
        </form>
      </Modal>

      {/* Activity History Modal */}
      <Modal
        open={Boolean(activityTarget)}
        onClose={() => setActivityTarget(null)}
        title="Meeting Activity History"
        description={activityTarget ? `${activityTarget.reference_code} — ${activityTarget.product_name}` : ''}
      >
        {activityLogs.length === 0 ? (
          <p className="text-sm text-zinc-500">No activity entries yet.</p>
        ) : (
          <div className="space-y-3">
            {activityLogs.map((log) => (
              <div key={log.id} className="border-l-2 border-zinc-200 pl-3 text-sm">
                <p className="text-zinc-900 font-medium">{log.description}</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {new Date(log.created_at).toLocaleString()} {log.actor_name ? `· ${log.actor_name}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
