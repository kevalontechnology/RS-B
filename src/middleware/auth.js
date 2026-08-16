const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const asyncWrapper = require('../utils/asyncWrapper');
const User = require('../models/User');
const { USER_STATUS } = require('../constants/statuses');

const authenticate = asyncWrapper(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw ApiError.unauthorized('Authentication token is missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Token has expired', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw ApiError.unauthorized('User belonging to this token no longer exists');
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden('User account is disabled or suspended', 'ACCOUNT_DISABLED');
  }

  req.user = user;
  next();
});

module.exports = { authenticate };
