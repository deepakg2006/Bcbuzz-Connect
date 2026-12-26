const { query } = require('../config/database');
const { sendSuccess } = require('../utils/response');
const ApiError = require('../utils/apiError');

async function listMyNotifications(req, res, next) {
  try {
    const result = await query(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.id]
    );
    return sendSuccess(res, result.rows, 'Notifications retrieved');
  } catch (err) {
    return next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    const result = await query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (result.rowCount === 0) {
      return next(new ApiError(404, 'Notification not found.'));
    }
    return sendSuccess(res, result.rows[0], 'Notification marked as read');
  } catch (err) {
    return next(err);
  }
}

module.exports = { listMyNotifications, markAsRead };
