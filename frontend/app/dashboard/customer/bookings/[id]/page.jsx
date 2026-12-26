'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { DashboardShell } from '../../../../../components/DashboardShell';
import { StatusBadge } from '../../../../../components/StatusBadge';
import { LoadingSpinner } from '../../../../../components/Feedback';
import { fetchBookingById } from '../../../../../services/bookingService';
import { fetchMeetingActivity } from '../../../../../services/meetingService';

export default function CustomerBookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([fetchBookingById(id), fetchMeetingActivity(id)])
      .then(([b, logs]) => {
        setBooking(b);
        setActivity(logs);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <DashboardShell
      allowedRoles={['customer', 'host', 'admin']}
      title="Booking Details"
      subtitle={booking ? `Reference: ${booking.reference_code}` : ''}
    >
      <Link href="/dashboard/customer/upcoming" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 mb-5">
        <ArrowLeft className="h-4 w-4" /> Back to meetings
      </Link>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
      ) : !booking ? null : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-zinc-900">{booking.product_name}</h2>
                <p className="text-sm text-zinc-500">Hosted by {booking.host_name}</p>
              </div>
              <StatusBadge status={booking.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-4 border-t border-zinc-100">
              <div>
                <p className="text-xs text-zinc-400">Start time</p>
                <p className="font-medium text-zinc-900">{new Date(booking.start_time).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">End time</p>
                <p className="font-medium text-zinc-900">{new Date(booking.end_time).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Duration</p>
                <p className="font-medium text-zinc-900">{booking.duration_minutes} minutes</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Provider</p>
                <p className="font-medium text-zinc-900">
                  {booking.provider} {booking.is_mock ? '(Development Mock)' : ''}
                </p>
              </div>
            </div>

            {booking.join_url && (
              <div className="pt-4 border-t border-zinc-100">
                <p className="text-xs text-zinc-400 mb-1">Meeting Link</p>
                <a
                  href={booking.join_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline break-all"
                >
                  {booking.join_url} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                {booking.passcode && (
                  <p className="text-xs text-zinc-500 mt-1">Passcode: <span className="font-mono">{booking.passcode}</span></p>
                )}
              </div>
            )}

            {booking.notes && (
              <div className="pt-4 border-t border-zinc-100">
                <p className="text-xs text-zinc-400 mb-1">Notes</p>
                <p className="text-sm text-zinc-700">{booking.notes}</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-zinc-200 p-6">
            <h3 className="text-sm font-semibold text-zinc-900 mb-4">Activity History</h3>
            {activity.length === 0 ? (
              <p className="text-xs text-zinc-500">No activity recorded.</p>
            ) : (
              <div className="space-y-4">
                {activity.map((log) => (
                  <div key={log.id} className="border-l-2 border-zinc-200 pl-3 text-xs">
                    <p className="font-medium text-zinc-900">{log.description}</p>
                    <p className="text-zinc-400 mt-0.5">{new Date(log.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
