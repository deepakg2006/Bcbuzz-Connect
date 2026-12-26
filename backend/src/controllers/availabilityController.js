const { getClient, query } = require('../config/database');
const { sendSuccess } = require('../utils/response');
const ApiError = require('../utils/apiError');
const cacheService = require('../services/cacheService');
const availabilityService = require('../services/availabilityService');

async function getSlots(req, res, next) {
  try {
    const { host_id, product_id, date, duration_minutes } = req.query;
    if (!host_id || !date) {
      return next(new ApiError(400, 'host_id and date (YYYY-MM-DD) query parameters are required.'));
    }

    const result = await availabilityService.getAvailableSlots({
      hostId: host_id,
      productId: product_id || null,
      dateStr: date,
      durationOverride: duration_minutes ? parseInt(duration_minutes, 10) : null,
    });

    return sendSuccess(res, result, 'Available slots retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getMyAvailability(req, res, next) {
  try {
    const data = await availabilityService.getHostAvailability(req.user.id);
    return sendSuccess(res, data, 'Availability retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getHostAvailabilityById(req, res, next) {
  try {
    const data = await availabilityService.getHostAvailability(req.params.hostId);
    return sendSuccess(res, data, 'Host availability retrieved');
  } catch (err) {
    return next(err);
  }
}

async function updateMyAvailability(req, res, next) {
  const client = await getClient();
  try {
    const hostId = req.user.id;
    const { windows } = req.body;

    await client.query('BEGIN');
    await client.query('DELETE FROM host_availability WHERE host_id = $1', [hostId]);

    for (const w of windows) {
      if (w.end_time <= w.start_time) {
        throw new ApiError(400, `End time (${w.end_time}) must be after start time (${w.start_time}).`);
      }
      await client.query(
        `INSERT INTO host_availability (host_id, day_of_week, start_time, end_time, is_active)
         VALUES ($1, $2, $3, $4, $5)`,
        [hostId, w.day_of_week, w.start_time, w.end_time, w.is_active]
      );
    }

    await client.query('COMMIT');
    await cacheService.invalidateAvailabilityCache(hostId);

    const updated = await availabilityService.getHostAvailability(hostId);
    return sendSuccess(res, updated, 'Weekly availability updated successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

async function createException(req, res, next) {
  try {
    const hostId = req.user.id;
    const { exception_date, is_unavailable, start_time, end_time, reason } = req.body;

    const result = await query(
      `INSERT INTO availability_exceptions (host_id, exception_date, is_unavailable, start_time, end_time, reason)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (host_id, exception_date) DO UPDATE SET
         is_unavailable = EXCLUDED.is_unavailable,
         start_time = EXCLUDED.start_time,
         end_time = EXCLUDED.end_time,
         reason = EXCLUDED.reason,
         updated_at = NOW()
       RETURNING *`,
      [
        hostId,
        exception_date,
        is_unavailable,
        is_unavailable ? null : start_time || null,
        is_unavailable ? null : end_time || null,
        reason || null,
      ]
    );

    await cacheService.invalidateAvailabilityCache(hostId);
    return sendSuccess(res, result.rows[0], 'Availability exception saved', 201);
  } catch (err) {
    return next(err);
  }
}

async function deleteException(req, res, next) {
  try {
    const { id } = req.params;
    const result = await query(
      `DELETE FROM availability_exceptions WHERE id = $1 AND host_id = $2 RETURNING id`,
      [id, req.user.id]
    );
    if (result.rowCount === 0) {
      return next(new ApiError(404, 'Availability exception not found.'));
    }
    await cacheService.invalidateAvailabilityCache(req.user.id);
    return sendSuccess(res, null, 'Availability exception removed');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSlots,
  getMyAvailability,
  getHostAvailabilityById,
  updateMyAvailability,
  createException,
  deleteException,
};
