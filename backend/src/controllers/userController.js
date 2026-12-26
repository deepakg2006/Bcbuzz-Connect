const { query } = require('../config/database');
const { sendSuccess } = require('../utils/response');
const ApiError = require('../utils/apiError');

async function getProfile(req, res) {
  return sendSuccess(res, { user: req.user }, 'Profile retrieved');
}

async function updateProfile(req, res, next) {
  try {
    const allowed = ['full_name', 'phone', 'company', 'job_title', 'timezone', 'bio'];
    const fields = [];
    const values = [];
    let idx = 1;

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        fields.push(`${key} = $${idx}`);
        values.push(req.body[key]);
        idx += 1;
      }
    }

    if (fields.length === 0) {
      return next(new ApiError(400, 'No valid profile fields provided to update.'));
    }

    values.push(req.user.id);
    const result = await query(
      `UPDATE users
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx}
       RETURNING id, full_name, email, phone, company, job_title, timezone, bio, is_active, created_at, updated_at`,
      values
    );

    return sendSuccess(
      res,
      { user: { ...result.rows[0], role: req.user.role } },
      'Profile updated successfully'
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = { getProfile, updateProfile };
