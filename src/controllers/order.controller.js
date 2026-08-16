const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const orderService = require('../services/order.service');
const auditLogService = require('../services/auditLog.service');

const createOrder = asyncWrapper(async (req, res) => {
  const order = await orderService.createOrder(req.body, req.user);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'ORDER_CREATED',
    module: 'ORDER',
    entityId: order._id,
    newValue: order
  });
  return successResponse(res, 201, 'Order created successfully', order);
});

const updateOrderStatus = asyncWrapper(async (req, res) => {
  const { status, notes } = req.body;
  const order = await orderService.updateOrderStatus(req.params.id, status, req.user, notes);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: `ORDER_${status}`,
    module: 'ORDER',
    entityId: order._id,
    newValue: { orderStatus: order.orderStatus }
  });
  return successResponse(res, 200, `Order status updated to ${status}`, order);
});

const getOrders = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, search = '', customerId, salesmanId, routeId, orderStatus, paymentStatus } = req.query;
  const filter = {};
  if (customerId) filter.customerId = customerId;
  if (salesmanId) filter.salesmanId = salesmanId;
  if (routeId) filter.routeId = routeId;
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  const { orders, total } = await orderService.getOrders(filter, req.user, page, limit, search);
  return paginatedResponse(res, 200, 'Orders retrieved successfully', orders, page, limit, total);
});

const getOrderById = asyncWrapper(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id, req.user);
  return successResponse(res, 200, 'Order details retrieved', order);
});

module.exports = {
  createOrder,
  updateOrderStatus,
  getOrders,
  getOrderById
};
