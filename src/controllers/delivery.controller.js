const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const deliveryService = require('../services/delivery.service');
const auditLogService = require('../services/auditLog.service');

const startDelivery = asyncWrapper(async (req, res) => {
  const delivery = await deliveryService.startDelivery(
    req.params.orderId,
    req.user,
    req.body.deliveryNotes
  );
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'DELIVERY_STARTED',
    module: 'DELIVERY',
    entityId: delivery._id,
    newValue: delivery
  });
  return successResponse(res, 200, 'Delivery started successfully', delivery);
});

const completeDelivery = asyncWrapper(async (req, res) => {
  const delivery = await deliveryService.completeDelivery(
    req.params.orderId,
    req.user,
    req.body.deliveryNotes,
    req.body.customerConfirmation
  );
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'DELIVERY_COMPLETED',
    module: 'DELIVERY',
    entityId: delivery._id,
    newValue: delivery
  });
  return successResponse(res, 200, 'Delivery completed successfully', delivery);
});

const getDeliveries = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, status, customerId } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (customerId) filter.customerId = customerId;

  const { deliveries, total } = await deliveryService.getDeliveries(filter, page, limit);
  return paginatedResponse(res, 200, 'Deliveries retrieved successfully', deliveries, page, limit, total);
});

const getTodayDeliveries = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { deliveries, total } = await deliveryService.getTodayDeliveries(page, limit);
  return paginatedResponse(res, 200, 'Today deliveries retrieved successfully', deliveries, page, limit, total);
});

const getDeliveryById = asyncWrapper(async (req, res) => {
  const delivery = await deliveryService.getDeliveryById(req.params.id);
  return successResponse(res, 200, 'Delivery details retrieved', delivery);
});

module.exports = {
  startDelivery,
  completeDelivery,
  getDeliveries,
  getTodayDeliveries,
  getDeliveryById
};
