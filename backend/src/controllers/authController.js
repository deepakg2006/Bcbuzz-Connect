const authService = require('../services/authService');
const { sendSuccess } = require('../utils/response');

async function register(req, res, next) {
  try {
    const result = await authService.registerCustomer(req.body);
    return sendSuccess(res, result, 'Registration successful', 201);
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    return sendSuccess(res, result, 'Login successful');
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return sendSuccess(res, { user: req.user }, 'Authenticated user retrieved');
}

async function logout(req, res) {
  res.clearCookie('auth_token');
  return sendSuccess(res, null, 'Logged out successfully');
}

module.exports = { register, login, me, logout };
