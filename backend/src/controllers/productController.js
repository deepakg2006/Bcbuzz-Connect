const { query } = require('../config/database');
const { sendSuccess } = require('../utils/response');
const ApiError = require('../utils/apiError');
const cacheService = require('../services/cacheService');

async function listProducts(req, res, next) {
  try {
    const includeInactive = req.query.include_inactive === 'true' && req.user?.role === 'admin';
    const cacheKey = includeInactive ? 'products:all' : 'products:active';

    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return sendSuccess(res, cached, 'Products retrieved (cached)', 200, { cache_hit: true });
    }

    const sql = `
      SELECT p.*,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', u.id,
                   'full_name', u.full_name,
                   'job_title', u.job_title,
                   'timezone', u.timezone
                 )
               ) FILTER (WHERE u.id IS NOT NULL AND u.is_active = TRUE),
               '[]'::json
             ) AS hosts
      FROM products p
      LEFT JOIN host_products hp ON hp.product_id = p.id
      LEFT JOIN users u ON u.id = hp.host_id
      ${includeInactive ? '' : 'WHERE p.is_active = TRUE'}
      GROUP BY p.id
      ORDER BY p.display_order ASC, p.name ASC
    `;

    const result = await query(sql);
    await cacheService.set(cacheKey, result.rows, 300);
    return sendSuccess(res, result.rows, 'Products retrieved', 200, { cache_hit: false });
  } catch (err) {
    return next(err);
  }
}

async function getProductBySlugOrId(req, res, next) {
  try {
    const { identifier } = req.params;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    const cacheKey = `products:item:${identifier}`;

    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return sendSuccess(res, cached, 'Product retrieved (cached)', 200, { cache_hit: true });
    }

    const result = await query(
      `SELECT p.*,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', u.id,
                    'full_name', u.full_name,
                    'email', u.email,
                    'job_title', u.job_title,
                    'timezone', u.timezone,
                    'bio', u.bio
                  )
                ) FILTER (WHERE u.id IS NOT NULL AND u.is_active = TRUE),
                '[]'::json
              ) AS hosts
       FROM products p
       LEFT JOIN host_products hp ON hp.product_id = p.id
       LEFT JOIN users u ON u.id = hp.host_id
       WHERE ${isUuid ? 'p.id = $1' : 'p.slug = $1'}
       GROUP BY p.id`,
      [identifier]
    );

    if (result.rowCount === 0) {
      return next(new ApiError(404, 'Product not found.'));
    }

    await cacheService.set(cacheKey, result.rows[0], 300);
    return sendSuccess(res, result.rows[0], 'Product retrieved', 200, { cache_hit: false });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const p = req.body;
    const result = await query(
      `INSERT INTO products
         (slug, name, tagline, description, features, default_duration_minutes, buffer_minutes, is_active, display_order)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9)
       RETURNING *`,
      [
        p.slug,
        p.name,
        p.tagline || null,
        p.description,
        JSON.stringify(p.features || []),
        p.default_duration_minutes,
        p.buffer_minutes,
        p.is_active,
        p.display_order,
      ]
    );
    await cacheService.invalidateProductsCache();
    return sendSuccess(res, result.rows[0], 'Product created successfully', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const allowed = [
      'slug',
      'name',
      'tagline',
      'description',
      'features',
      'default_duration_minutes',
      'buffer_minutes',
      'is_active',
      'display_order',
    ];
    const fields = [];
    const values = [];
    let idx = 1;

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        if (key === 'features') {
          fields.push(`${key} = $${idx}::jsonb`);
          values.push(JSON.stringify(req.body[key]));
        } else {
          fields.push(`${key} = $${idx}`);
          values.push(req.body[key]);
        }
        idx += 1;
      }
    }

    if (fields.length === 0) {
      return next(new ApiError(400, 'No fields provided to update.'));
    }

    values.push(id);
    const result = await query(
      `UPDATE products SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`,
      values
    );

    if (result.rowCount === 0) {
      return next(new ApiError(404, 'Product not found.'));
    }

    await cacheService.invalidateProductsCache();
    return sendSuccess(res, result.rows[0], 'Product updated successfully');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProducts,
  getProductBySlugOrId,
  createProduct,
  updateProduct,
};
