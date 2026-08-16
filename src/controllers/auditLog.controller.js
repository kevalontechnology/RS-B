const asyncWrapper = require('../utils/asyncWrapper');
const { paginatedResponse } = require('../utils/responseHandler');
const auditLogService = require('../services/auditLog.service');

const getAuditLogs = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, module: moduleName, action, userId } = req.query;
  const filter = {};
  if (moduleName) filter.module = moduleName;
  if (action) filter.action = action;
  if (userId) filter.userId = userId;

  const { logs, total } = await auditLogService.getAuditLogs(filter, page, limit);
  return paginatedResponse(res, 200, 'Audit logs retrieved', logs, page, limit, total);
});

module.exports = {
  getAuditLogs
};
