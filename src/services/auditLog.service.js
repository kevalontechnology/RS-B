const AuditLog = require('../models/AuditLog');

const createAuditLog = async ({
  userId,
  role,
  action,
  module: moduleName,
  entityId,
  oldValue = null,
  newValue = null,
  ipAddress = '',
  userAgent = ''
}) => {
  try {
    await AuditLog.create({
      userId,
      role,
      action,
      module: moduleName,
      entityId,
      oldValue,
      newValue,
      ipAddress,
      userAgent
    });
  } catch (error) {
    console.error(`[Audit Log Error] Failed to log action '${action}': ${error.message}`);
  }
};

const getAuditLogs = async (query = {}, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const logs = await AuditLog.find(query)
    .populate('userId', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await AuditLog.countDocuments(query);
  return { logs, total };
};

module.exports = {
  createAuditLog,
  getAuditLogs
};
