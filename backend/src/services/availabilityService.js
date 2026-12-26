const { query } = require('../config/database');
const ApiError = require('../utils/apiError');
const cacheService = require('./cacheService');
const { getDayOfWeek, generateAvailableSlots, isValidTimeZone } = require('../utils/time');

async function getSystemSettingsMap() {
  const res = await query('SELECT key, value FROM system_settings');
  return Object.fromEntries(res.rows.map((r) => [r.key, r.value]));
}

async function getHostAvailability(hostId) {
  const windowsRes = await query(
    `SELECT id, host_id, day_of_week, start_time, end_time, is_active
     FROM host_availability
     WHERE host_id = $1
     ORDER BY day_of_week ASC, start_time ASC`,
    [hostId]
  );
  const exceptionsRes = await query(
    `SELECT id, host_id, exception_date, is_unavailable, start_time, end_time, reason
     FROM availability_exceptions
     WHERE host_id = $1 AND exception_date >= CURRENT_DATE
     ORDER BY exception_date ASC`,
    [hostId]
  );
  return {
    weekly_windows: windowsRes.rows,
    exceptions: exceptionsRes.rows,
  };
}

async function getAvailableSlots({ hostId, productId, dateStr, durationOverride = null }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new ApiError(400, 'Invalid date format. Use YYYY-MM-DD.');
  }

  const cacheKey = `availability:${hostId}:${productId || 'default'}:${dateStr}:${durationOverride || 'default'}`;
  const cached = await cacheService.get(cacheKey);
  if (cached) {
    return { ...cached, cache_hit: true };
  }

  // Validate host exists
  const hostRes = await query(
    `SELECT u.id, u.full_name, u.timezone, u.is_active, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [hostId]
  );
  if (hostRes.rowCount === 0 || hostRes.rows[0].role !== 'host' || !hostRes.rows[0].is_active) {
    throw new ApiError(404, 'Host not found or inactive.');
  }
  const host = hostRes.rows[0];
  const hostTz = isValidTimeZone(host.timezone) ? host.timezone : 'UTC';

  const settings = await getSystemSettingsMap();
  let durationMinutes = Number(settings.default_meeting_duration_minutes || 30);
  let bufferMinutes = Number(settings.default_buffer_minutes || 10);
  const minNoticeMinutes = Number(settings.min_booking_notice_minutes || 30);

  if (productId) {
    const productRes = await query(
      `SELECT id, name, default_duration_minutes, buffer_minutes, is_active
       FROM products WHERE id = $1`,
      [productId]
    );
    if (productRes.rowCount === 0 || !productRes.rows[0].is_active) {
      throw new ApiError(404, 'Product not found or inactive.');
    }
    durationMinutes = productRes.rows[0].default_duration_minutes;
    bufferMinutes = productRes.rows[0].buffer_minutes;
  }

  if (durationOverride) {
    durationMinutes = Number(durationOverride);
  }

  const dayOfWeek = getDayOfWeek(dateStr);

  const windowsRes = await query(
    `SELECT day_of_week, start_time, end_time, is_active
     FROM host_availability
     WHERE host_id = $1 AND day_of_week = $2 AND is_active = TRUE
     ORDER BY start_time ASC`,
    [hostId, dayOfWeek]
  );

  const exceptionRes = await query(
    `SELECT exception_date, is_unavailable, start_time, end_time, reason
     FROM availability_exceptions
     WHERE host_id = $1 AND exception_date = $2`,
    [hostId, dateStr]
  );

  // Pull bookings around this date (buffer +- 1 day to handle any timezone offset safely)
  const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
  dayStart.setUTCDate(dayStart.getUTCDate() - 1);
  const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const bookingsRes = await query(
    `SELECT id, start_time, end_time, status
     FROM bookings
     WHERE host_id = $1
       AND status IN ('pending', 'confirmed', 'in_progress')
       AND start_time < $3
       AND end_time > $2`,
    [hostId, dayStart.toISOString(), dayEnd.toISOString()]
  );

  const slots = generateAvailableSlots({
    dateStr,
    timeZone: hostTz,
    availabilityWindows: windowsRes.rows,
    exception: exceptionRes.rows[0] || null,
    existingBookings: bookingsRes.rows,
    durationMinutes,
    bufferMinutes,
    minNoticeMinutes,
    stepMinutes: 15,
  });

  const payload = {
    host_id: hostId,
    product_id: productId || null,
    date: dateStr,
    timezone: hostTz,
    duration_minutes: durationMinutes,
    buffer_minutes: bufferMinutes,
    exception: exceptionRes.rows[0] || null,
    slots,
  };

  await cacheService.set(cacheKey, payload, 120);
  return { ...payload, cache_hit: false };
}

module.exports = {
  getSystemSettingsMap,
  getHostAvailability,
  getAvailableSlots,
};
