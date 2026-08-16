const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const customerService = require('../services/customer.service');
const auditLogService = require('../services/auditLog.service');

const createCustomer = asyncWrapper(async (req, res) => {
  const customer = await customerService.createCustomer(req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CUSTOMER_CREATED',
    module: 'CUSTOMER',
    entityId: customer._id,
    newValue: customer
  });
  return successResponse(res, 201, 'Customer created successfully', customer);
});

const getCustomers = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, search = '', status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const { customers, total } = await customerService.getCustomers(filter, req.user, page, limit, search);
  return paginatedResponse(res, 200, 'Customers retrieved successfully', customers, page, limit, total);
});

const getCustomerById = asyncWrapper(async (req, res) => {
  const customer = await customerService.getCustomerById(req.params.id, req.user);
  return successResponse(res, 200, 'Customer details retrieved', customer);
});

const updateCustomer = asyncWrapper(async (req, res) => {
  const oldCustomer = await customerService.getCustomerById(req.params.id, req.user);
  const updatedCustomer = await customerService.updateCustomer(req.params.id, req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CUSTOMER_UPDATED',
    module: 'CUSTOMER',
    entityId: updatedCustomer._id,
    oldValue: oldCustomer,
    newValue: updatedCustomer
  });
  return successResponse(res, 200, 'Customer updated successfully', updatedCustomer);
});

const deleteCustomer = asyncWrapper(async (req, res) => {
  const customer = await customerService.deleteCustomer(req.params.id);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CUSTOMER_DELETED',
    module: 'CUSTOMER',
    entityId: customer._id
  });
  return successResponse(res, 200, 'Customer deleted successfully');
});

const updateCustomerStatus = asyncWrapper(async (req, res) => {
  const customer = await customerService.updateCustomerStatus(req.params.id, req.body.status);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CUSTOMER_STATUS_UPDATED',
    module: 'CUSTOMER',
    entityId: customer._id,
    newValue: { status: customer.status }
  });
  return successResponse(res, 200, 'Customer status updated', customer);
});

const assignSalesman = asyncWrapper(async (req, res) => {
  const customer = await customerService.assignSalesman(req.params.id, req.body.salesmanId);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'SALESMAN_ASSIGNED_TO_CUSTOMER',
    module: 'CUSTOMER',
    entityId: customer._id,
    newValue: { assignedSalesman: customer.assignedSalesman }
  });
  return successResponse(res, 200, 'Salesman assigned successfully', customer);
});

const assignRoute = asyncWrapper(async (req, res) => {
  const customer = await customerService.assignRoute(req.params.id, req.body.routeId);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'ROUTE_ASSIGNED_TO_CUSTOMER',
    module: 'CUSTOMER',
    entityId: customer._id,
    newValue: { assignedRoute: customer.assignedRoute }
  });
  return successResponse(res, 200, 'Route assigned successfully', customer);
});

const getCustomerOrders = asyncWrapper(async (req, res) => {
  await customerService.getCustomerById(req.params.id, req.user); // authorization check
  const { page = 1, limit = 20 } = req.query;
  const { orders, total } = await customerService.getCustomerOrders(req.params.id, page, limit);
  return paginatedResponse(res, 200, 'Customer orders retrieved', orders, page, limit, total);
});

const getCustomerPayments = asyncWrapper(async (req, res) => {
  await customerService.getCustomerById(req.params.id, req.user);
  const { page = 1, limit = 20 } = req.query;
  const { payments, total } = await customerService.getCustomerPayments(req.params.id, page, limit);
  return paginatedResponse(res, 200, 'Customer payments retrieved', payments, page, limit, total);
});

const getCustomerLedger = asyncWrapper(async (req, res) => {
  await customerService.getCustomerById(req.params.id, req.user);
  const { page = 1, limit = 50 } = req.query;
  const data = await customerService.getCustomerLedger(req.params.id, page, limit);
  return paginatedResponse(res, 200, 'Customer ledger retrieved', data.ledgerEntries, page, limit, data.total);
});

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
  updateCustomerStatus,
  assignSalesman,
  assignRoute,
  getCustomerOrders,
  getCustomerPayments,
  getCustomerLedger
};
