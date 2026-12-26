'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, ExternalLink } from 'lucide-react';
import { DashboardShell } from '../../../../components/DashboardShell';
import { Button } from '../../../../components/Button';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Modal } from '../../../../components/Modal';
import { LoadingSpinner, EmptyState } from '../../../../components/Feedback';
import { useToast } from '../../../../hooks/useToast';
import { cancelBooking, fetchBookings, rescheduleBooking } from '../../../../services/bookingService';

export default function CustomerUpcomingPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:00');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    fetchBookings({ scope: 'upcoming' })
      .then((res) => setBookings(res.items))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate) return;
    setBusy(true);
    try {
      const iso = new Date(`${rescheduleDate}T${rescheduleTime}:00`).toISOString();
      await rescheduleBooking(rescheduleTarget.id, { start_time: iso });
      toast.success('Meeting rescheduled successfully.');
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
      toast.success('Booking cancelled.');
      setCancelTarget(null);
      setCancelReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      allowedRoles={['customer']}
      title="Upcoming Meetings"
      subtitle="Join upcoming demos, reschedule, or cancel bookings."
    >
      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No upcoming meetings"
          description="Book a product demonstration to see it here."
          action={<Link href="/book"><Button size="sm">Book a Demo</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white rounded-xl border border-zinc-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-zinc-400">{b.reference_code}</span>
                  <h3 className="text-base font-semibold text-zinc-900">{b.product_name}</h3>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-sm text-zinc-600">
                  {new Date(b.start_time).toLocaleString()} — {new Date(b.end_time).toLocaleTimeString()} ({b.duration_minutes} min)
                </p>
                <p className="text-xs text-zinc-500">Host: {b.host_name}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {b.join_url && (
                  <a href={b.join_url} target="_blank" rel="noreferrer">
                    <Button variant="accent" size="sm">
                      Join <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                )}
                <Link href={`/dashboard/customer/bookings/${b.id}`}>
                  <Button variant="secondary" size="sm">Details</Button>
                </Link>
                {b.status === 'confirmed' && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setRescheduleTarget(b);
                        setRescheduleDate(new Date(b.start_time).toISOString().slice(0, 10));
                      }}
                    >
                      Reschedule
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => setCancelTarget(b)}
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule meeting"
        description={rescheduleTarget ? `${rescheduleTarget.product_name} (${rescheduleTarget.reference_code})` : ''}
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">New Date</label>
              <input
                required
                type="date"
                value={rescheduleDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">New Time (local)</label>
              <input
                required
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Confirm Reschedule'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel booking"
        description="Are you sure you want to cancel this meeting?"
      >
        <form onSubmit={handleCancel} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Reason (optional)</label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              placeholder="Let the host know why you're cancelling..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep Booking</Button>
            <Button type="submit" variant="danger" disabled={busy}>
              {busy ? 'Cancelling...' : 'Cancel Booking'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
