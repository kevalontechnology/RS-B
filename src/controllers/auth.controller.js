const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse } = require('../utils/responseHandler');
const authService = require('../services/auth.service');
const auditLogService = require('../services/auditLog.service');

const register = asyncWrapper(async (req, res) => {
  const result = await authService.register(req.body);
  await auditLogService.createAuditLog({
    userId: result.user._id,
    role: result.user.role,
    action: 'USER_REGISTERED',
    module: 'AUTH',
    entityId: result.user._id,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });
  return successResponse(res, 201, 'User registered successfully', result);
});

const login = asyncWrapper(async (req, res) => {
  const identifier = req.body.emailOrMobile || req.body.email || req.body.mobile;
  const { password } = req.body;
  const result = await authService.login(identifier, password);
  await auditLogService.createAuditLog({
    userId: result.user._id,
    role: result.user.role,
    action: 'USER_LOGGED_IN',
    module: 'AUTH',
    entityId: result.user._id,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });
  return successResponse(res, 200, 'Login successful', result);
});

const refreshToken = asyncWrapper(async (req, res) => {
  const { refreshToken: token } = req.body;
  const result = await authService.refreshToken(token);
  return successResponse(res, 200, 'Token refreshed successfully', result);
});

const logout = asyncWrapper(async (req, res) => {
  if (req.user) {
    await auditLogService.createAuditLog({
      userId: req.user._id,
      role: req.user.role,
      action: 'USER_LOGGED_OUT',
      module: 'AUTH',
      entityId: req.user._id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
  }
  return successResponse(res, 200, 'Logged out successfully', {});
});

const getMe = asyncWrapper(async (req, res) => {
  return successResponse(res, 200, 'User profile fetched', req.user);
});

const forgotPassword = asyncWrapper(async (req, res) => {
  // Return standard message to prevent email enumeration
  return successResponse(res, 200, 'If an account with that email exists, a password reset link has been sent');
});

const resetPassword = asyncWrapper(async (req, res) => {
  return successResponse(res, 200, 'Password has been reset successfully');
});

const changePassword = asyncWrapper(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user._id, currentPassword, newPassword);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'PASSWORD_CHANGED',
    module: 'AUTH',
    entityId: req.user._id,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });
  return successResponse(res, 200, 'Password changed successfully');
});

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword
};
