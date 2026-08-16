const express = require('express');
const router = express.Router();
const salesmanController = require('../../controllers/salesman.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const {
  createSalesmanSchema,
  updateSalesmanSchema,
  updateSalesmanStatusSchema
} = require('../../validators/salesman.validator');

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN), validate(createSalesmanSchema), salesmanController.createSalesman);
router.get('/', authorize(ROLES.ADMIN), salesmanController.getSalesmen);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.SALESMAN), salesmanController.getSalesmanById);
router.patch('/:id', authorize(ROLES.ADMIN), validate(updateSalesmanSchema), salesmanController.updateSalesman);
router.patch('/:id/status', authorize(ROLES.ADMIN), validate(updateSalesmanStatusSchema), salesmanController.updateSalesmanStatus);

router.get('/:id/orders', authorize(ROLES.ADMIN, ROLES.SALESMAN), salesmanController.getSalesmanOrders);
router.get('/:id/collections', authorize(ROLES.ADMIN, ROLES.SALESMAN), salesmanController.getSalesmanCollections);
router.get('/:id/performance', authorize(ROLES.ADMIN, ROLES.SALESMAN), salesmanController.getSalesmanPerformance);

module.exports = router;
