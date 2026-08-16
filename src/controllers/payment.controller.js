const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const paymentService = require('../services/payment.service');
const auditLogService = require('../services/auditLog.service');

const createPayment = asyncWrapper(async (req, res) => {
  const payment = await paymentService.createPayment(req.body, req.user);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'PAYMENT_CREATED',
    module: 'PAYMENT',
    entityId: payment._id,
    newValue: payment
  });
  return successResponse(res, 201, 'Payment recorded successfully', payment);
});

const getPayments = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, customerId, orderId, method, status } = req.query;
  const filter = {};
  if (customerId) filter.customerId = customerId;
  if (orderId) filter.orderId = orderId;
  if (method) filter.method = method;
  if (status) filter.status = status;

  const { payments, total } = await paymentService.getPayments(filter, req.user, page, limit);
  return paginatedResponse(res, 200, 'Payments retrieved successfully', payments, page, limit, total);
});

const getPaymentById = asyncWrapper(async (req, res) => {
  const payment = await paymentService.getPaymentById(req.params.id, req.user);
  return successResponse(res, 200, 'Payment details retrieved', payment);
});

module.exports = {
  createPayment,
  getPayments,
  getPaymentById
};
