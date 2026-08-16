const express = require('express');
const router = express.Router();
const ledgerController = require('../../controllers/ledger.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { ROLES } = require('../../constants/roles');

router.use(authenticate);

router.get('/', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), ledgerController.getLedgerEntries);

module.exports = router;
