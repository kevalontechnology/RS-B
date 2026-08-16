const ApiError = require('../utils/apiError');
const { errorResponse } = require('../utils/responseHandler');
const logger = require('../utils/logger');
const env = require('../config/env');

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    let statusCode = error.statusCode || error.status || 500;
    let message = error.message || 'Internal Server Error';
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let errors = [];

    // Mongoose CastError (Invalid ID)
    if (error.name === 'CastError') {
      statusCode = 400;
      message = `Invalid ${error.path}: ${error.value}`;
      errorCode = 'INVALID_ID';
    }

    // Mongoose Duplicate Key Error (E11000)
    if (error.code === 11000) {
      statusCode = 409;
      const field = Object.keys(error.keyValue)[0];
      const value = error.keyValue[field];
      message = `Duplicate value '${value}' for field '${field}'`;
      errorCode = 'DUPLICATE_KEY';
    }

    // Mongoose ValidationError
    if (error.name === 'ValidationError') {
      statusCode = 422;
      message = 'Validation error occurred';
      errorCode = 'VALIDATION_ERROR';
      errors = Object.values(error.errors).map((el) => ({
        field: el.path,
        message: el.message
      }));
    }

    // JWT Errors
    if (error.name === 'JsonWebTokenError') {
      statusCode = 401;
      message = 'Invalid authentication token';
      errorCode = 'INVALID_TOKEN';
    }

    if (error.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Token has expired';
      errorCode = 'TOKEN_EXPIRED';
    }

    error = new ApiError(statusCode, message, errorCode, errors);
  }

  // Log error
  if (error.statusCode >= 500) {
    logger.error(`[${req.method}] ${req.originalUrl} - ${err.stack || err.message}`);
  } else {
    logger.warn(`[${req.method}] ${req.originalUrl} - ${error.statusCode} ${error.message}`);
  }

  // In production, mask internal server error message
  const clientMessage =
    env.NODE_ENV === 'production' && error.statusCode === 500
      ? 'An unexpected error occurred on the server'
      : error.message;

  return errorResponse(res, error.statusCode, clientMessage, error.errorCode, error.errors);
};

module.exports = errorHandler;
