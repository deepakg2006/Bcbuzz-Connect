const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/database');
const ApiError = require('../utils/apiError');

async function authenticate(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.headers.cookie) {
      const cookies = req.headers.cookie.split(';').reduce((acc, part) => {
        const [k, ...v] = part.trim().split('=');
        if (k) acc[k] = decodeURIComponent(v.join('='));
        return acc;
      }, {});
      if (cookies.auth_token) token = cookies.auth_token;
    }

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch {
      return next(new ApiError(401, 'Invalid or expired authentication token.'));
    }

    const result = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.company, u.job_title, u.timezone, u.bio, u.is_active,
              r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [decoded.sub]
    );

    if (result.rowCount === 0) {
      return next(new ApiError(401, 'User account not found.'));
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return next(new ApiError(403, 'This account has been deactivated.'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
