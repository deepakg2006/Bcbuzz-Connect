const crypto = require('crypto');
const { getClient, query } = require('../config/database');
const ApiError = require('../utils/apiError');
const cacheService = require('./cacheService');
const { createMeetingWithFallback } = require('./meetingProviders');
const { notifyBookingEvent } = require('./notificationService');
const { getSystemSettingsMap } = require('./availabilityService');

function generateReferenceCode() {
  return `BCB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function logActivity(client, { bookingId, actorId, action, description, previousState = null, newState = null }) {
  await client.query(
    `INSERT INTO meeting_activity_logs (booking_id, actor_id, action, description, previous_state, new_state)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
    [
      bookingId,
      actorId || null,
      action,
      description,
      previousState ? JSON.stringify(previousState) : null,
      newState ? JSON.stringify(newState) : null,
    ]
  );
}

async function fetchBookingDetailsById(bookingId, db = { query }) {
  const res = await db.query(
    `SELECT b.*,
            p.name AS product_name, p.slug AS product_slug, p.tagline AS product_tagline,
            h.full_name AS host_name, h.email AS host_email, h.job_title AS host_job_title, h.timezone AS host_timezone,
            c.full_name AS account_customer_name, c.email AS account_customer_email,
            m.id AS meeting_id, m.provider, m.external_meeting_id, m.join_url, m.host_url, m.passcode,
            m.is_mock, m.provider_status, m.metadata AS meeting_metadata,
            m.actual_started_at, m.actual_ended_at
     FROM bookings b
     JOIN products p ON p.id = b.product_id
     JOIN users h ON h.id = b.host_id
     JOIN users c ON c.id = b.customer_id
     LEFT JOIN meeting_details m ON m.booking_id = b.id
     WHERE b.id = $1`,
    [bookingId]
  );
  return res.rows[0] || null;
}

async function createBooking({ payload, currentUser }) {
  const settings = await getSystemSettingsMap();
  const minNoticeMinutes = Number(settings.min_booking_notice_minutes || 30);
  const startDate = new Date(payload.start_time);

  if (Number.isNaN(startDate.getTime())) {
    throw new ApiError(400, 'Invalid start_time value.');
  }

  const now = new Date();
  if (startDate.getTime() < now.getTime() + minNoticeMinutes * 60 * 1000) {
    throw new ApiError(
      400,
      `Bookings must be made at least ${minNoticeMinutes} minutes in advance and cannot be in the past.`
    );
  }

  const client = await getClient();
  let createdBooking;
  let product;
  let host;

  try {
    await client.query('BEGIN');

    // Lock the host row to serialize concurrent booking requests for the same host
    const hostRes = await client.query(
      `SELECT u.id, u.full_name, u.email, u.timezone, u.is_active, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1
       FOR UPDATE OF u`,
      [payload.host_id]
    );
    if (hostRes.rowCount === 0 || hostRes.rows[0].role !== 'host' || !hostRes.rows[0].is_active) {
      throw new ApiError(404, 'Selected host was not found or is inactive.');
    }
    host = hostRes.rows[0];

    const productRes = await client.query(
      'SELECT * FROM products WHERE id = $1 AND is_active = TRUE',
      [payload.product_id]
    );
    if (productRes.rowCount === 0) {
      throw new ApiError(404, 'Selected product was not found or is inactive.');
    }
    product = productRes.rows[0];

    // Confirm host is assigned to this product
    const hpRes = await client.query(
      'SELECT 1 FROM host_products WHERE host_id = $1 AND product_id = $2',
      [host.id, product.id]
    );
    if (hpRes.rowCount === 0) {
      throw new ApiError(400, 'Selected host is not assigned to this product.');
    }

    const durationMinutes = payload.duration_minutes || product.default_duration_minutes;
    const bufferMinutes = product.buffer_minutes ?? Number(settings.default_buffer_minutes || 10);
    const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

    // Check overlapping active bookings INCLUDING buffer time
    const bufferedStart = new Date(startDate.getTime() - bufferMinutes * 60 * 1000);
    const bufferedEnd = new Date(endDate.getTime() + bufferMinutes * 60 * 1000);

    const conflictRes = await client.query(
      `SELECT id, reference_code, start_time, end_time
       FROM bookings
       WHERE host_id = $1
         AND status IN ('pending', 'confirmed', 'in_progress')
         AND start_time < $3
         AND end_time > $2
       LIMIT 1`,
      [host.id, bufferedStart.toISOString(), bufferedEnd.toISOString()]
    );

    if (conflictRes.rowCount > 0) {
      throw new ApiError(
        409,
        'This time slot conflicts with an existing booking (including buffer time). Please select another slot.'
      );
    }

    // Check blocked exception date (in host timezone)
    const dateFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: host.timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const hostDateStr = dateFormatter.format(startDate);
    const excRes = await client.query(
      `SELECT is_unavailable, reason FROM availability_exceptions
       WHERE host_id = $1 AND exception_date = $2`,
      [host.id, hostDateStr]
    );
    if (excRes.rowCount > 0 && excRes.rows[0].is_unavailable) {
      throw new ApiError(409, `Host is unavailable on ${hostDateStr}.`);
    }

    const referenceCode = generateReferenceCode();
    const insertRes = await client.query(
      `INSERT INTO bookings (
        reference_code, product_id, host_id, customer_id,
        customer_name, customer_email, customer_company, customer_phone,
        notes, start_time, end_time, duration_minutes, buffer_minutes,
        timezone, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'confirmed')
      RETURNING *`,
      [
        referenceCode,
        product.id,
        host.id,
        currentUser.id,
        payload.customer_name || currentUser.full_name,
        payload.customer_email || currentUser.email,
        payload.customer_company || currentUser.company || null,
        payload.customer_phone || currentUser.phone || null,
        payload.notes || null,
        startDate.toISOString(),
        endDate.toISOString(),
        durationMinutes,
        bufferMinutes,
        payload.timezone || currentUser.timezone || 'UTC',
      ]
    );

    createdBooking = insertRes.rows[0];

    // Generate meeting link via adapter (real if configured, clearly marked mock otherwise)
    const requestedProvider = payload.provider || settings.default_meeting_provider || 'mock';
    const meetingData = await createMeetingWithFallback(requestedProvider, {
      booking: createdBooking,
      product,
      host,
    });

    await client.query(
      `INSERT INTO meeting_details (
        booking_id, provider, external_meeting_id, join_url, host_url, passcode,
        is_mock, provider_status, metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
      [
        createdBooking.id,
        meetingData.provider,
        meetingData.external_meeting_id,
        meetingData.join_url,
        meetingData.host_url,
        meetingData.passcode,
        meetingData.is_mock,
        meetingData.provider_status,
        JSON.stringify(meetingData.metadata || {}),
      ]
    );

    await logActivity(client, {
      bookingId: createdBooking.id,
      actorId: currentUser.id,
      action: 'booking_created',
      description: `Booking ${referenceCode} created for ${product.name} (${durationMinutes} min).`,
      newState: {
        status: 'confirmed',
        start_time: createdBooking.start_time,
        end_time: createdBooking.end_time,
        duration_minutes: durationMinutes,
        provider: meetingData.provider,
      },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // Invalidate Valkey availability cache for this host
  await cacheService.invalidateAvailabilityCache(host.id);

  const fullBooking = await fetchBookingDetailsById(createdBooking.id);

  // Send notifications asynchronously (non-blocking for core persistence)
  try {
    await notifyBookingEvent({
      type: 'booking_confirmed',
      booking: fullBooking,
      customer: { id: currentUser.id, email: fullBooking.customer_email },
      host: { id: host.id, email: host.email, full_name: host.full_name },
      product,
      meetingUrl: fullBooking.join_url,
    });
  } catch (notifyErr) {
    console.warn('[Booking] Notification failed:', notifyErr.message);
  }

  return fullBooking;
}

async function rescheduleBooking({ bookingId, startTime, durationMinutes, reason, currentUser }) {
  const newStart = new Date(startTime);
  if (Number.isNaN(newStart.getTime())) {
    throw new ApiError(400, 'Invalid start_time.');
  }
  if (newStart.getTime() < Date.now()) {
    throw new ApiError(400, 'Cannot reschedule a booking into the past.');
  }

  const client = await getClient();
  let previousState;
  let updatedBooking;

  try {
    await client.query('BEGIN');

    const res = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    if (res.rowCount === 0) throw new ApiError(404, 'Booking not found.');
    const booking = res.rows[0];

    // Permission check
    const isOwner = booking.customer_id === currentUser.id;
    const isAssignedHost = booking.host_id === currentUser.id;
    const isAdmin = currentUser.role === 'admin';
    if (!isOwner && !isAssignedHost && !isAdmin) {
      throw new ApiError(403, 'You are not authorized to reschedule this booking.');
    }

    if (['cancelled', 'completed'].includes(booking.status)) {
      throw new ApiError(400, `Cannot reschedule a ${booking.status} booking.`);
    }

    // Lock host row to avoid concurrent conflicts
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [booking.host_id]);

    const newDuration = durationMinutes || booking.duration_minutes;
    const newEnd = new Date(newStart.getTime() + newDuration * 60 * 1000);
    const bufferMs = (booking.buffer_minutes || 0) * 60 * 1000;

    const conflict = await client.query(
      `SELECT id, reference_code FROM bookings
       WHERE host_id = $1
         AND id <> $2
         AND status IN ('pending', 'confirmed', 'in_progress')
         AND start_time < $4
         AND end_time > $3
       LIMIT 1`,
      [
        booking.host_id,
        booking.id,
        new Date(newStart.getTime() - bufferMs).toISOString(),
        new Date(newEnd.getTime() + bufferMs).toISOString(),
      ]
    );

    if (conflict.rowCount > 0) {
      throw new ApiError(409, 'Requested reschedule time conflicts with another meeting.');
    }

    previousState = {
      start_time: booking.start_time,
      end_time: booking.end_time,
      duration_minutes: booking.duration_minutes,
    };

    const upd = await client.query(
      `UPDATE bookings
       SET start_time = $1, end_time = $2, duration_minutes = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [newStart.toISOString(), newEnd.toISOString(), newDuration, booking.id]
    );
    updatedBooking = upd.rows[0];

    await logActivity(client, {
      bookingId: booking.id,
      actorId: currentUser.id,
      action: 'booking_rescheduled',
      description: `Meeting rescheduled by ${currentUser.full_name} (${currentUser.role}).${reason ? ` Reason: ${reason}` : ''}`,
      previousState,
      newState: {
        start_time: updatedBooking.start_time,
        end_time: updatedBooking.end_time,
        duration_minutes: updatedBooking.duration_minutes,
      },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await cacheService.invalidateAvailabilityCache(updatedBooking.host_id);
  const fullBooking = await fetchBookingDetailsById(updatedBooking.id);

  try {
    await notifyBookingEvent({
      type: 'booking_rescheduled',
      booking: fullBooking,
      customer: { id: fullBooking.customer_id, email: fullBooking.customer_email },
      host: { id: fullBooking.host_id, email: fullBooking.host_email, full_name: fullBooking.host_name },
      product: { name: fullBooking.product_name },
      meetingUrl: fullBooking.join_url,
      extraNote: reason ? `Reason: ${reason}` : '',
    });
  } catch (notifyErr) {
    console.warn('[Booking] Reschedule notification failed:', notifyErr.message);
  }

  return fullBooking;
}

async function cancelBooking({ bookingId, reason, currentUser }) {
  const client = await getClient();
  let updatedBooking;

  try {
    await client.query('BEGIN');

    const res = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [bookingId]);
    if (res.rowCount === 0) throw new ApiError(404, 'Booking not found.');
    const booking = res.rows[0];

    const isOwner = booking.customer_id === currentUser.id;
    const isAssignedHost = booking.host_id === currentUser.id;
    const isAdmin = currentUser.role === 'admin';
    if (!isOwner && !isAssignedHost && !isAdmin) {
      throw new ApiError(403, 'You are not authorized to cancel this booking.');
    }

    if (['cancelled', 'completed'].includes(booking.status)) {
      throw new ApiError(400, `Booking is already ${booking.status}.`);
    }

    const upd = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', cancellation_reason = $1, cancelled_by = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [reason || null, currentUser.id, booking.id]
    );
    updatedBooking = upd.rows[0];

    await logActivity(client, {
      bookingId: booking.id,
      actorId: currentUser.id,
      action: 'booking_cancelled',
      description: `Meeting cancelled by ${currentUser.full_name} (${currentUser.role}).${reason ? ` Reason: ${reason}` : ''}`,
      previousState: { status: booking.status },
      newState: { status: 'cancelled', reason: reason || null },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await cacheService.invalidateAvailabilityCache(updatedBooking.host_id);
  const fullBooking = await fetchBookingDetailsById(updatedBooking.id);

  try {
    await notifyBookingEvent({
      type: 'booking_cancelled',
      booking: fullBooking,
      customer: { id: fullBooking.customer_id, email: fullBooking.customer_email },
      host: { id: fullBooking.host_id, email: fullBooking.host_email, full_name: fullBooking.host_name },
      product: { name: fullBooking.product_name },
      extraNote: reason || '',
    });
  } catch (notifyErr) {
    console.warn('[Booking] Cancellation notification failed:', notifyErr.message);
  }

  return fullBooking;
}

module.exports = {
  logActivity,
  fetchBookingDetailsById,
  createBooking,
  rescheduleBooking,
  cancelBooking,
};
