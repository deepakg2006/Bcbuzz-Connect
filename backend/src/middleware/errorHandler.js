const ApiError = require('../utils/apiError');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

function errorHandler(err, req, res, next) {
  // Handle PostgreSQL specific errors cleanly
  if (err && err.code) {
    if (err.code === '23505') {
      return sendError(res, 'A record with this unique value already exists.', 409, {
        constraint: err.constraint,
      });
    }
    if (err.code === '23P01') {
      return sendError(
        res,
        'This time slot conflicts with an existing meeting for the selected host.',
        409,
        { constraint: err.constraint }
      );
    }
    if (err.code === '23503') {
      return sendError(res, 'Referenced record does not exist or is in use.', 400);
    }
    if (err.code === '22P02') {
      return sendError(res, 'Invalid identifier or input format.', 400);
    }
    if (err.code === '23514') {
      return sendError(res, 'Input violates a database validation rule.', 400);
    }
  }

  if (err instanceof ApiError) {
    return sendError(res, err.message, err.statusCode, err.details);
  }

  if (err.type === 'entity.parse.failed') {
    return sendError(res, 'Malformed JSON in request body.', 400);
  }

  console.error('[Error]', err.stack || err.message);
  return sendError(
    res,
    process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error',
    500
  );
}

module.exports = { notFoundHandler, errorHandler };
