const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const salesmanService = require('../services/salesman.service');
const auditLogService = require('../services/auditLog.service');

const createSalesman = asyncWrapper(async (req, res) => {
  const salesman = await salesmanService.createSalesman(req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'SALESMAN_CREATED',
    module: 'SALESMAN',
    entityId: salesman._id,
    newValue: salesman
  });
  return successResponse(res, 201, 'Salesman created successfully', salesman);
});

const getSalesmen = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, search = '', status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const { salesmen, total } = await salesmanService.getSalesmen(filter, page, limit, search);
  return paginatedResponse(res, 200, 'Salesmen retrieved successfully', salesmen, page, limit, total);
});

const getSalesmanById = asyncWrapper(async (req, res) => {
  const salesman = await salesmanService.getSalesmanById(req.params.id, req.user);
  return successResponse(res, 200, 'Salesman profile retrieved', salesman);
});

const updateSalesman = asyncWrapper(async (req, res) => {
  const oldSalesman = await salesmanService.getSalesmanById(req.params.id, req.user);
  const updatedSalesman = await salesmanService.updateSalesman(req.params.id, req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'SALESMAN_UPDATED',
    module: 'SALESMAN',
    entityId: updatedSalesman._id,
    oldValue: oldSalesman,
    newValue: updatedSalesman
  });
  return successResponse(res, 200, 'Salesman updated successfully', updatedSalesman);
});

const updateSalesmanStatus = asyncWrapper(async (req, res) => {
  const salesman = await salesmanService.updateSalesmanStatus(req.params.id, req.body.status);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'SALESMAN_STATUS_UPDATED',
    module: 'SALESMAN',
    entityId: salesman._id,
    newValue: { status: salesman.status }
  });
  return successResponse(res, 200, 'Salesman status updated', salesman);
});

const getSalesmanOrders = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { orders, total } = await salesmanService.getSalesmanOrders(req.params.id, page, limit);
  return paginatedResponse(res, 200, 'Salesman orders retrieved', orders, page, limit, total);
});

const getSalesmanCollections = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { collections, total } = await salesmanService.getSalesmanCollections(req.params.id, page, limit);
  return paginatedResponse(res, 200, 'Salesman collections retrieved', collections, page, limit, total);
});

const getSalesmanPerformance = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const performance = await salesmanService.getSalesmanPerformance(req.params.id, startDate, endDate);
  return successResponse(res, 200, 'Salesman performance report retrieved', performance);
});

module.exports = {
  createSalesman,
  getSalesmen,
  getSalesmanById,
  updateSalesman,
  updateSalesmanStatus,
  getSalesmanOrders,
  getSalesmanCollections,
  getSalesmanPerformance
};
