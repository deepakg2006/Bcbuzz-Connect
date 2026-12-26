const { query } = require('../config/database');
const { sendSuccess } = require('../utils/response');

async function listHosts(req, res, next) {
  try {
    const { product_id } = req.query;
    const params = [];
    let where = "r.name = 'host' AND u.is_active = TRUE";

    if (product_id) {
      params.push(product_id);
      where += ` AND EXISTS (SELECT 1 FROM host_products hp2 WHERE hp2.host_id = u.id AND hp2.product_id = $${params.length})`;
    }

    const result = await query(
      `SELECT u.id, u.full_name, u.email, u.job_title, u.timezone, u.bio,
              COALESCE(
                json_agg(
                  json_build_object('id', p.id, 'name', p.name, 'slug', p.slug)
                ) FILTER (WHERE p.id IS NOT NULL),
                '[]'::json
              ) AS products
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN host_products hp ON hp.host_id = u.id
       LEFT JOIN products p ON p.id = hp.product_id
       WHERE ${where}
       GROUP BY u.id
       ORDER BY u.full_name ASC`,
      params
    );

    return sendSuccess(res, result.rows, 'Hosts retrieved');
  } catch (err) {
    return next(err);
  }
}

async function listHostCustomers(req, res, next) {
  try {
    const hostId = req.user.id;
    const result = await query(
      `SELECT c.id, c.full_name, c.email, c.company, c.phone, c.timezone,
              COUNT(b.id)::int AS total_meetings,
              MAX(b.start_time) AS last_meeting_at
       FROM bookings b
       JOIN users c ON c.id = b.customer_id
       WHERE b.host_id = $1
       GROUP BY c.id
       ORDER BY last_meeting_at DESC`,
      [hostId]
    );
    return sendSuccess(res, result.rows, 'Host customers retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getHostOverview(req, res, next) {
  try {
    const hostId = req.user.id;
    const statsRes = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'confirmed' AND start_time >= NOW())::int AS upcoming_count,
         COUNT(*) FILTER (WHERE status IN ('confirmed', 'in_progress') AND DATE(start_time AT TIME ZONE 'UTC') = CURRENT_DATE)::int AS today_count,
         COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress_count,
         COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_count,
         COUNT(DISTINCT customer_id)::int AS total_customers
       FROM bookings
       WHERE host_id = $1`,
      [hostId]
    );

    const todayRes = await query(
      `SELECT b.*, p.name AS product_name, m.join_url, m.provider, m.is_mock
       FROM bookings b
       JOIN products p ON p.id = b.product_id
       LEFT JOIN meeting_details m ON m.booking_id = b.id
       WHERE b.host_id = $1
         AND b.status IN ('confirmed', 'in_progress')
         AND DATE(b.start_time AT TIME ZONE 'UTC') = CURRENT_DATE
       ORDER BY b.start_time ASC`,
      [hostId]
    );

    return sendSuccess(
      res,
      { stats: statsRes.rows[0], today_meetings: todayRes.rows },
      'Host overview retrieved'
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = { listHosts, listHostCustomers, getHostOverview };
