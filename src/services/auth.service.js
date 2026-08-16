const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { USER_STATUS, ROLES } = require('../constants/statuses');

const generateTokens = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role
  };

  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN
  });

  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN
  });

  return { accessToken, refreshToken };
};

const register = async (userData) => {
  const existingEmail = await User.findOne({ email: userData.email.toLowerCase() });
  if (existingEmail) {
    throw ApiError.conflict('User with this email already exists', 'EMAIL_IN_USE');
  }

  const existingMobile = await User.findOne({ mobile: userData.mobile });
  if (existingMobile) {
    throw ApiError.conflict('User with this mobile number already exists', 'MOBILE_IN_USE');
  }

  const user = await User.create(userData);
  const tokens = generateTokens(user);

  return { user, ...tokens };
};

const login = async (emailOrMobile, password) => {
  const user = await User.findOne({
    $or: [{ email: emailOrMobile.toLowerCase() }, { mobile: emailOrMobile }]
  }).select('+password');

  if (!user) {
    throw ApiError.unauthorized('Invalid email/mobile or password', 'INVALID_CREDENTIALS');
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Your account is deactivated or suspended', 'ACCOUNT_DISABLED');
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    throw ApiError.unauthorized('Invalid email/mobile or password', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = generateTokens(user);

  return { user, ...tokens };
};

const refreshToken = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch (error) {
    throw ApiError.unauthorized('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(decoded.id);
  if (!user || user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.unauthorized('User not found or account disabled');
  }

  return generateTokens(user);
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  user.password = newPassword;
  await user.save();
  return true;
};

module.exports = {
  generateTokens,
  register,
  login,
  refreshToken,
  changePassword
};
