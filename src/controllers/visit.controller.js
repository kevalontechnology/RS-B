const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const visitService = require('../services/visit.service');
const auditLogService = require('../services/auditLog.service');

const startVisit = asyncWrapper(async (req, res) => {
  const visit = await visitService.startVisit(req.body, req.user);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'VISIT_STARTED',
    module: 'VISIT',
    entityId: visit._id,
    newValue: visit
  });
  return successResponse(res, 201, 'Visit started successfully', visit);
});

const completeVisit = asyncWrapper(async (req, res) => {
  const visit = await visitService.completeVisit(req.params.id, req.body, req.user);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'VISIT_COMPLETED',
    module: 'VISIT',
    entityId: visit._id,
    newValue: visit
  });
  return successResponse(res, 200, 'Visit completed successfully', visit);
});

const getTodayVisits = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { visits, total } = await visitService.getTodayVisits(req.user, page, limit);
  return paginatedResponse(res, 200, 'Today visits retrieved successfully', visits, page, limit, total);
});

const getVisitHistory = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, salesmanId, customerId, status } = req.query;
  const filter = {};
  if (salesmanId) filter.salesmanId = salesmanId;
  if (customerId) filter.customerId = customerId;
  if (status) filter.status = status;

  const { visits, total } = await visitService.getVisitHistory(filter, req.user, page, limit);
  return paginatedResponse(res, 200, 'Visit history retrieved successfully', visits, page, limit, total);
});

module.exports = {
  startVisit,
  completeVisit,
  getTodayVisits,
  getVisitHistory
};
