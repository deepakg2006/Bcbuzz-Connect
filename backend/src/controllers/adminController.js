const bcrypt = require('bcryptjs');
const { getClient, query } = require('../config/database');
const { sendSuccess } = require('../utils/response');
const ApiError = require('../utils/apiError');
const cacheService = require('../services/cacheService');
const { getProviderStatuses } = require('../services/meetingProviders');
const { isSmtpConfigured } = require('../services/emailService');

async function getStats(req, res, next) {
  try {
    const counts = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'customer') AS total_customers,
        (SELECT COUNT(*)::int FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'host') AS total_hosts,
        (SELECT COUNT(*)::int FROM products WHERE is_active = TRUE) AS active_products,
        (SELECT COUNT(*)::int FROM bookings) AS total_bookings,
        (SELECT COUNT(*)::int FROM bookings WHERE status = 'confirmed' AND start_time >= NOW()) AS upcoming_bookings,
        (SELECT COUNT(*)::int FROM bookings WHERE status = 'in_progress') AS live_meetings,
        (SELECT COUNT(*)::int FROM bookings WHERE status = 'completed') AS completed_bookings,
        (SELECT COUNT(*)::int FROM bookings WHERE status = 'cancelled') AS cancelled_bookings
    `);

    const byProduct = await query(`
      SELECT p.name, COUNT(b.id)::int AS booking_count
      FROM products p
      LEFT JOIN bookings b ON b.product_id = p.id
      GROUP BY p.id, p.name
      ORDER BY p.display_order ASC
    `);

    return sendSuccess(
      res,
      {
        summary: counts.rows[0],
        bookings_by_product: byProduct.rows,
        providers: getProviderStatuses(),
        email_smtp_configured: isSmtpConfigured(),
      },
      'Admin platform statistics retrieved'
    );
  } catch (err) {
    return next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    const result = await query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.company, u.job_title, u.timezone, u.is_active, u.created_at,
             COUNT(b.id)::int AS total_bookings
      FROM users u
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN bookings b ON b.customer_id = u.id
      WHERE r.name = 'customer'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    return sendSuccess(res, result.rows, 'Customers retrieved');
  } catch (err) {
    return next(err);
  }
}

async function listAllHosts(req, res, next) {
  try {
    const result = await query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.job_title, u.timezone, u.bio, u.is_active, u.created_at,
             COALESCE(
               json_agg(DISTINCT jsonb_build_object('id', p.id, 'name', p.name, 'slug', p.slug))
               FILTER (WHERE p.id IS NOT NULL),
               '[]'::json
             ) AS products,
             COUNT(DISTINCT b.id)::int AS total_bookings
      FROM users u
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN host_products hp ON hp.host_id = u.id
      LEFT JOIN products p ON p.id = hp.product_id
      LEFT JOIN bookings b ON b.host_id = u.id
      WHERE r.name = 'host'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    return sendSuccess(res, result.rows, 'Hosts retrieved');
  } catch (err) {
    return next(err);
  }
}

async function createHost(req, res, next) {
  const client = await getClient();
  try {
    const { full_name, email, password, phone, job_title, timezone, bio, product_ids } = req.body;
    await client.query('BEGIN');

    const roleRes = await client.query("SELECT id FROM roles WHERE name = 'host'");
    const passwordHash = await bcrypt.hash(password, 10);

    const userRes = await client.query(
      `INSERT INTO users (role_id, full_name, email, password_hash, phone, company, job_title, timezone, bio)
       VALUES ($1, $2, $3, $4, $5, 'BCBUZZ Connect', $6, $7, $8)
       RETURNING id, full_name, email, phone, job_title, timezone, bio, is_active, created_at`,
      [roleRes.rows[0].id, full_name, email, passwordHash, phone || null, job_title || null, timezone || 'UTC', bio || null]
    );
    const host = userRes.rows[0];

    for (const pid of product_ids || []) {
      await client.query(
        `INSERT INTO host_products (host_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [host.id, pid]
      );
    }

    // Default Mon–Fri 09:00–17:00 schedule for new hosts
    for (const day of [1, 2, 3, 4, 5]) {
      await client.query(
        `INSERT INTO host_availability (host_id, day_of_week, start_time, end_time, is_active)
         VALUES ($1, $2, '09:00:00', '17:00:00', TRUE)`,
        [host.id, day]
      );
    }

    await client.query('COMMIT');
    await cacheService.invalidateProductsCache();
    return sendSuccess(res, { ...host, role: 'host' }, 'Host created successfully', 201);
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

async function assignHostProducts(req, res, next) {
  const client = await getClient();
  try {
    const { hostId } = req.params;
    const { product_ids } = req.body;

    await client.query('BEGIN');
    await client.query('DELETE FROM host_products WHERE host_id = $1', [hostId]);
    for (const pid of product_ids) {
      await client.query(
        'INSERT INTO host_products (host_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [hostId, pid]
      );
    }
    await client.query('COMMIT');

    await cacheService.invalidateProductsCache();
    await cacheService.invalidateAvailabilityCache(hostId);
    return sendSuccess(res, { host_id: hostId, product_ids }, 'Host product assignments updated');
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { userId } = req.params;
    const { is_active } = req.body;

    if (userId === req.user.id && !is_active) {
      return next(new ApiError(400, 'You cannot deactivate your own admin account.'));
    }

    const result = await query(
      `UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2
       RETURNING id, full_name, email, is_active`,
      [is_active, userId]
    );
    if (result.rowCount === 0) return next(new ApiError(404, 'User not found.'));

    await cacheService.invalidateProductsCache();
    return sendSuccess(res, result.rows[0], 'User status updated');
  } catch (err) {
    return next(err);
  }
}

async function listAllBookings(req, res, next) {
  try {
    const { status } = req.query;
    const params = [];
    let where = '';
    if (status) {
      params.push(status);
      where = 'WHERE b.status = $1';
    }
    const result = await query(
      `SELECT b.*, p.name AS product_name, h.full_name AS host_name, h.email AS host_email,
              m.provider, m.join_url, m.is_mock
       FROM bookings b
       JOIN products p ON p.id = b.product_id
       JOIN users h ON h.id = b.host_id
       LEFT JOIN meeting_details m ON m.booking_id = b.id
       ${where}
       ORDER BY b.start_time DESC
       LIMIT 200`,
      params
    );
    return sendSuccess(res, result.rows, 'All bookings retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const result = await query('SELECT key, value, description, updated_at FROM system_settings ORDER BY key ASC');
    return sendSuccess(res, result.rows, 'System settings retrieved');
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  const client = await getClient();
  try {
    const { settings } = req.body;
    await client.query('BEGIN');
    for (const [key, value] of Object.entries(settings)) {
      await client.query(
        `INSERT INTO system_settings (key, value, updated_by, updated_at)
         VALUES ($1, $2::jsonb, $3, NOW())
         ON CONFLICT (key) DO UPDATE SET
           value = EXCLUDED.value,
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()`,
        [key, JSON.stringify(value), req.user.id]
      );
    }
    await client.query('COMMIT');
    await cacheService.invalidateAvailabilityCache();
    const result = await query('SELECT key, value, description, updated_at FROM system_settings ORDER BY key ASC');
    return sendSuccess(res, result.rows, 'System settings updated');
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  getStats,
  listCustomers,
  listAllHosts,
  createHost,
  assignHostProducts,
  updateUserStatus,
  listAllBookings,
  getSettings,
  updateSettings,
};
