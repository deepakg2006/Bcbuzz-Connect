const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/database');
const ApiError = require('../utils/apiError');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function sanitizeUser(u) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    role: u.role,
    phone: u.phone,
    company: u.company,
    job_title: u.job_title,
    timezone: u.timezone,
    bio: u.bio,
    is_active: u.is_active,
    created_at: u.created_at,
  };
}

async function registerCustomer(data) {
  const existing = await query('SELECT id FROM users WHERE email = $1', [data.email]);
  if (existing.rowCount > 0) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const roleRes = await query("SELECT id FROM roles WHERE name = 'customer'");
  if (roleRes.rowCount === 0) {
    throw new ApiError(500, 'Customer role is missing. Run database seed script.');
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const insertRes = await query(
    `INSERT INTO users (role_id, full_name, email, password_hash, phone, company, job_title, timezone)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, full_name, email, phone, company, job_title, timezone, bio, is_active, created_at`,
    [
      roleRes.rows[0].id,
      data.full_name,
      data.email,
      passwordHash,
      data.phone || null,
      data.company || null,
      data.job_title || null,
      data.timezone || 'UTC',
    ]
  );

  const user = { ...insertRes.rows[0], role: 'customer' };
  const token = signToken(user);
  return { user: sanitizeUser(user), token };
}

async function loginUser({ email, password }) {
  const res = await query(
    `SELECT u.*, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = $1`,
    [email]
  );

  if (res.rowCount === 0) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const user = res.rows[0];
  if (!user.is_active) {
    throw new ApiError(403, 'This account has been deactivated. Contact an administrator.');
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user);
  return { user: sanitizeUser(user), token };
}

module.exports = {
  signToken,
  sanitizeUser,
  registerCustomer,
  loginUser,
};
