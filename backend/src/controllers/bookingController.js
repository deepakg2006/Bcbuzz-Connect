const { query } = require('../config/database');
const { sendSuccess } = require('../utils/response');
const ApiError = require('../utils/apiError');
const bookingService = require('../services/bookingService');

async function createBooking(req, res, next) {
  try {
    const booking = await bookingService.createBooking({
      payload: req.body,
      currentUser: req.user,
    });
    return sendSuccess(res, booking, 'Booking confirmed successfully', 201);
  } catch (err) {
    return next(err);
  }
}

async function listBookings(req, res, next) {
  try {
    const { status, scope, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    if (req.user.role === 'customer') {
      params.push(req.user.id);
      conditions.push(`b.customer_id = $${params.length}`);
    } else if (req.user.role === 'host') {
      params.push(req.user.id);
      conditions.push(`b.host_id = $${params.length}`);
    }

    if (status) {
      params.push(status);
      conditions.push(`b.status = $${params.length}`);
    }

    if (scope === 'upcoming') {
      conditions.push(`b.end_time >= NOW() AND b.status IN ('pending', 'confirmed', 'in_progress')`);
    } else if (scope === 'previous') {
      conditions.push(`(b.end_time < NOW() OR b.status IN ('completed', 'cancelled', 'no_show'))`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderDir = scope === 'previous' ? 'DESC' : 'ASC';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM bookings b ${whereClause}`,
      params
    );

    const listParams = [...params, limitNum, offset];
    const result = await query(
      `SELECT b.*,
              p.name AS product_name, p.slug AS product_slug,
              h.full_name AS host_name, h.email AS host_email, h.job_title AS host_job_title,
              m.provider, m.join_url, m.host_url, m.passcode, m.is_mock, m.provider_status
       FROM bookings b
       JOIN products p ON p.id = b.product_id
       JOIN users h ON h.id = b.host_id
       LEFT JOIN meeting_details m ON m.booking_id = b.id
       ${whereClause}
       ORDER BY b.start_time ${orderDir}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return sendSuccess(res, result.rows, 'Bookings retrieved', 200, {
      page: pageNum,
      limit: limitNum,
      total: countRes.rows[0].total,
      total_pages: Math.ceil(countRes.rows[0].total / limitNum),
    });
  } catch (err) {
    return next(err);
  }
}

async function getBookingById(req, res, next) {
  try {
    const booking = await bookingService.fetchBookingDetailsById(req.params.id);
    if (!booking) return next(new ApiError(404, 'Booking not found.'));

    const isAllowed =
      req.user.role === 'admin' ||
      booking.customer_id === req.user.id ||
      booking.host_id === req.user.id;
    if (!isAllowed) {
      return next(new ApiError(403, 'You are not authorized to view this booking.'));
    }

    return sendSuccess(res, booking, 'Booking retrieved');
  } catch (err) {
    return next(err);
  }
}

async function reschedule(req, res, next) {
  try {
    const updated = await bookingService.rescheduleBooking({
      bookingId: req.params.id,
      startTime: req.body.start_time,
      durationMinutes: req.body.duration_minutes,
      reason: req.body.reason,
      currentUser: req.user,
    });
    return sendSuccess(res, updated, 'Booking rescheduled successfully');
  } catch (err) {
    return next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const updated = await bookingService.cancelBooking({
      bookingId: req.params.id,
      reason: req.body.reason,
      currentUser: req.user,
    });
    return sendSuccess(res, updated, 'Booking cancelled successfully');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createBooking,
  listBookings,
  getBookingById,
  reschedule,
  cancel,
};
