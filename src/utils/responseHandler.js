const successResponse = (res, statusCode = 200, message = 'Success', data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

const paginatedResponse = (res, statusCode = 200, message = 'Success', data = [], page = 1, limit = 20, total = 0) => {
  const totalPages = Math.ceil(total / limit) || 1;
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: Number(total),
      totalPages
    }
  });
};

const errorResponse = (res, statusCode = 500, message = 'Internal Server Error', errorCode = 'INTERNAL_ERROR', errors = []) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errorCode,
    errors
  });
};

module.exports = {
  successResponse,
  paginatedResponse,
  errorResponse
};
