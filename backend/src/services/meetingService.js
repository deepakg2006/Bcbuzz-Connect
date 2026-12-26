const { getClient, query } = require('../config/database');
const ApiError = require('../utils/apiError');
const cacheService = require('./cacheService');
const { notifyBookingEvent } = require('./notificationService');
const { logActivity, fetchBookingDetailsById } = require('./bookingService');

function assertHostOrAdmin(booking, currentUser) {
  const isAssignedHost = currentUser.role === 'host' && booking.host_id === currentUser.id;
  const isAdmin = currentUser.role === 'admin';
  if (!isAssignedHost && !isAdmin) {
    throw new ApiError(403, 'Only the assigned host or an administrator can control this meeting.');
  }
}

async function startMeeting({ bookingId, currentUser }) {
  const client = await getClient();
  let updated;
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    if (res.rowCount === 0) throw new ApiError(404, 'Booking not found.');
    const booking = res.rows[0];
    assertHostOrAdmin(booking, currentUser);

    if (booking.status !== 'confirmed') {
      throw new ApiError(400, `Cannot start a meeting with status "${booking.status}".`);
    }

    const upd = await client.query(
      `UPDATE bookings SET status = 'in_progress', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [booking.id]
    );
    updated = upd.rows[0];

    await client.query(
      `UPDATE meeting_details SET actual_started_at = NOW(), updated_at = NOW() WHERE booking_id = $1`,
      [booking.id]
    );

    await logActivity(client, {
      bookingId: booking.id,
      actorId: currentUser.id,
      action: 'meeting_started',
      description: `Meeting started by ${currentUser.full_name}.`,
      previousState: { status: booking.status },
      newState: { status: 'in_progress' },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const full = await fetchBookingDetailsById(updated.id);
  try {
    await notifyBookingEvent({
      type: 'meeting_started',
      booking: full,
      customer: { id: full.customer_id, email: full.customer_email },
      host: { id: full.host_id, email: full.host_email, full_name: full.host_name },
      product: { name: full.product_name },
      meetingUrl: full.join_url,
    });
  } catch (err) {
    console.warn('[Meeting] Start notification failed:', err.message);
  }
  return full;
}

async function endMeeting({ bookingId, currentUser }) {
  const client = await getClient();
  let updated;
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    if (res.rowCount === 0) throw new ApiError(404, 'Booking not found.');
    const booking = res.rows[0];
    assertHostOrAdmin(booking, currentUser);

    if (!['in_progress', 'confirmed'].includes(booking.status)) {
      throw new ApiError(400, `Cannot end a meeting with status "${booking.status}".`);
    }

    const upd = await client.query(
      `UPDATE bookings SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [booking.id]
    );
    updated = upd.rows[0];

    await client.query(
      `UPDATE meeting_details
       SET actual_ended_at = NOW(),
           actual_started_at = COALESCE(actual_started_at, NOW()),
           updated_at = NOW()
       WHERE booking_id = $1`,
      [booking.id]
    );

    await logActivity(client, {
      bookingId: booking.id,
      actorId: currentUser.id,
      action: 'meeting_ended',
      description: `Meeting ended by ${currentUser.full_name}.`,
      previousState: { status: booking.status },
      newState: { status: 'completed' },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await cacheService.invalidateAvailabilityCache(updated.host_id);
  const full = await fetchBookingDetailsById(updated.id);
  try {
    await notifyBookingEvent({
      type: 'meeting_ended',
      booking: full,
      customer: { id: full.customer_id, email: full.customer_email },
      host: { id: full.host_id, email: full.host_email, full_name: full.host_name },
      product: { name: full.product_name },
    });
  } catch (err) {
    console.warn('[Meeting] End notification failed:', err.message);
  }
  return full;
}

async function extendMeeting({ bookingId, additionalMinutes, reason, currentUser }) {
  const client = await getClient();
  let updated;
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    if (res.rowCount === 0) throw new ApiError(404, 'Booking not found.');
    const booking = res.rows[0];
    assertHostOrAdmin(booking, currentUser);

    if (!['confirmed', 'in_progress'].includes(booking.status)) {
      throw new ApiError(400, `Cannot extend a meeting with status "${booking.status}".`);
    }

    // Lock host row to guarantee atomic conflict check
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [booking.host_id]);

    const oldEnd = new Date(booking.end_time);
    const newEnd = new Date(oldEnd.getTime() + additionalMinutes * 60 * 1000);
    const newDuration = booking.duration_minutes + additionalMinutes;

    if (newDuration > 360) {
      throw new ApiError(400, 'Total meeting duration cannot exceed 360 minutes.');
    }

    const bufferMs = (booking.buffer_minutes || 0) * 60 * 1000;
    const conflict = await client.query(
      `SELECT id, reference_code, start_time, end_time
       FROM bookings
       WHERE host_id = $1
         AND id <> $2
         AND status IN ('pending', 'confirmed', 'in_progress')
         AND start_time < $4
         AND end_time > $3
       LIMIT 1`,
      [
        booking.host_id,
        booking.id,
        new Date(booking.start_time).toISOString(),
        new Date(newEnd.getTime() + bufferMs).toISOString(),
      ]
    );

    if (conflict.rowCount > 0) {
      throw new ApiError(
        409,
        `Cannot extend by ${additionalMinutes} minutes: conflicts with upcoming booking ${conflict.rows[0].reference_code}.`,
        { conflicting_booking: conflict.rows[0].reference_code }
      );
    }

    const upd = await client.query(
      `UPDATE bookings
       SET end_time = $1, duration_minutes = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [newEnd.toISOString(), newDuration, booking.id]
    );
    updated = upd.rows[0];

    await logActivity(client, {
      bookingId: booking.id,
      actorId: currentUser.id,
      action: 'meeting_extended',
      description: `Meeting extended by +${additionalMinutes} min (from ${booking.duration_minutes} to ${newDuration} min) by ${currentUser.full_name}.${reason ? ` Reason: ${reason}` : ''}`,
      previousState: { end_time: booking.end_time, duration_minutes: booking.duration_minutes },
      newState: { end_time: updated.end_time, duration_minutes: updated.duration_minutes },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await cacheService.invalidateAvailabilityCache(updated.host_id);
  const full = await fetchBookingDetailsById(updated.id);
  try {
    await notifyBookingEvent({
      type: 'meeting_extended',
      booking: full,
      customer: { id: full.customer_id, email: full.customer_email },
      host: { id: full.host_id, email: full.host_email, full_name: full.host_name },
      product: { name: full.product_name },
      extraNote: reason ? `Note: ${reason}` : '',
    });
  } catch (err) {
    console.warn('[Meeting] Extend notification failed:', err.message);
  }
  return full;
}

async function reduceMeeting({ bookingId, newDurationMinutes, reason, currentUser }) {
  const client = await getClient();
  let updated;
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    if (res.rowCount === 0) throw new ApiError(404, 'Booking not found.');
    const booking = res.rows[0];
    assertHostOrAdmin(booking, currentUser);

    if (!['confirmed', 'in_progress'].includes(booking.status)) {
      throw new ApiError(400, `Cannot reduce duration of a meeting with status "${booking.status}".`);
    }

    if (newDurationMinutes >= booking.duration_minutes) {
      throw new ApiError(
        400,
        `New duration (${newDurationMinutes} min) must be less than current duration (${booking.duration_minutes} min). Use Extend Meeting to add time.`
      );
    }

    const startMs = new Date(booking.start_time).getTime();
    const newEnd = new Date(startMs + newDurationMinutes * 60 * 1000);

    const upd = await client.query(
      `UPDATE bookings
       SET end_time = $1, duration_minutes = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [newEnd.toISOString(), newDurationMinutes, booking.id]
    );
    updated = upd.rows[0];

    await logActivity(client, {
      bookingId: booking.id,
      actorId: currentUser.id,
      action: 'meeting_reduced',
      description: `Meeting duration reduced from ${booking.duration_minutes} to ${newDurationMinutes} min by ${currentUser.full_name}.${reason ? ` Reason: ${reason}` : ''}`,
      previousState: { end_time: booking.end_time, duration_minutes: booking.duration_minutes },
      newState: { end_time: updated.end_time, duration_minutes: updated.duration_minutes },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await cacheService.invalidateAvailabilityCache(updated.host_id);
  const full = await fetchBookingDetailsById(updated.id);
  try {
    await notifyBookingEvent({
      type: 'meeting_reduced',
      booking: full,
      customer: { id: full.customer_id, email: full.customer_email },
      host: { id: full.host_id, email: full.host_email, full_name: full.host_name },
      product: { name: full.product_name },
      extraNote: reason ? `Note: ${reason}` : '',
    });
  } catch (err) {
    console.warn('[Meeting] Reduce notification failed:', err.message);
  }
  return full;
}

async function getMeetingActivity(bookingId, currentUser) {
  const booking = await fetchBookingDetailsById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.');

  const isAllowed =
    currentUser.role === 'admin' ||
    booking.host_id === currentUser.id ||
    booking.customer_id === currentUser.id;
  if (!isAllowed) {
    throw new ApiError(403, 'You are not authorized to view this activity history.');
  }

  const res = await query(
    `SELECT l.*, u.full_name AS actor_name, r.name AS actor_role
     FROM meeting_activity_logs l
     LEFT JOIN users u ON u.id = l.actor_id
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE l.booking_id = $1
     ORDER BY l.created_at DESC`,
    [bookingId]
  );
  return res.rows;
}

module.exports = {
  startMeeting,
  endMeeting,
  extendMeeting,
  reduceMeeting,
  getMeetingActivity,
};
