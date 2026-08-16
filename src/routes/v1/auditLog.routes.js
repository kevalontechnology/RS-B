const express = require('express');
const router = express.Router();
const auditLogController = require('../../controllers/auditLog.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { ROLES } = require('../../constants/roles');

router.use(authenticate);
router.use(authorize(ROLES.ADMIN));

router.get('/', auditLogController.getAuditLogs);

module.exports = router;
