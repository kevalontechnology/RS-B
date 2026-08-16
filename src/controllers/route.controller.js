const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const routeService = require('../services/route.service');
const auditLogService = require('../services/auditLog.service');

const createRoute = asyncWrapper(async (req, res) => {
  const route = await routeService.createRoute(req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'ROUTE_CREATED',
    module: 'ROUTE',
    entityId: route._id,
    newValue: route
  });
  return successResponse(res, 201, 'Route created successfully', route);
});

const getRoutes = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, search = '', status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const { routes, total } = await routeService.getRoutes(filter, req.user, page, limit, search);
  return paginatedResponse(res, 200, 'Routes retrieved successfully', routes, page, limit, total);
});

const getRouteById = asyncWrapper(async (req, res) => {
  const route = await routeService.getRouteById(req.params.id, req.user);
  return successResponse(res, 200, 'Route details retrieved', route);
});

const updateRoute = asyncWrapper(async (req, res) => {
  const oldRoute = await routeService.getRouteById(req.params.id, req.user);
  const updatedRoute = await routeService.updateRoute(req.params.id, req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'ROUTE_UPDATED',
    module: 'ROUTE',
    entityId: updatedRoute._id,
    oldValue: oldRoute,
    newValue: updatedRoute
  });
  return successResponse(res, 200, 'Route updated successfully', updatedRoute);
});

const deleteRoute = asyncWrapper(async (req, res) => {
  const route = await routeService.deleteRoute(req.params.id);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'ROUTE_DELETED',
    module: 'ROUTE',
    entityId: route._id
  });
  return successResponse(res, 200, 'Route deleted successfully');
});

const assignSalesman = asyncWrapper(async (req, res) => {
  const route = await routeService.assignRouteSalesman(req.params.id, req.body.salesmanId);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'SALESMAN_ASSIGNED_TO_ROUTE',
    module: 'ROUTE',
    entityId: route._id,
    newValue: { assignedSalesman: route.assignedSalesman }
  });
  return successResponse(res, 200, 'Salesman assigned to route successfully', route);
});

const updateRouteCustomers = asyncWrapper(async (req, res) => {
  const route = await routeService.updateRouteCustomers(req.params.id, req.body.customerIds);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'ROUTE_CUSTOMERS_UPDATED',
    module: 'ROUTE',
    entityId: route._id,
    newValue: { customerIds: route.customerIds }
  });
  return successResponse(res, 200, 'Route customers updated successfully', route);
});

const getRoutePerformance = asyncWrapper(async (req, res) => {
  const { startDate, endDate } = req.query;
  const performance = await routeService.getRoutePerformance(req.params.id, startDate, endDate);
  return successResponse(res, 200, 'Route performance retrieved', performance);
});

module.exports = {
  createRoute,
  getRoutes,
  getRouteById,
  updateRoute,
  deleteRoute,
  assignSalesman,
  updateRouteCustomers,
  getRoutePerformance
};
