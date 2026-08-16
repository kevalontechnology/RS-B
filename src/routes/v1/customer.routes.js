const express = require('express');
const router = express.Router();
const customerController = require('../../controllers/customer.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const {
  createCustomerSchema,
  updateCustomerSchema,
  updateCustomerStatusSchema,
  assignSalesmanSchema,
  assignRouteSchema
} = require('../../validators/customer.validator');

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN), validate(createCustomerSchema), customerController.createCustomer);
router.get('/', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), customerController.getCustomers);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), customerController.getCustomerById);
router.patch('/:id', authorize(ROLES.ADMIN), validate(updateCustomerSchema), customerController.updateCustomer);
router.delete('/:id', authorize(ROLES.ADMIN), customerController.deleteCustomer);

router.patch('/:id/status', authorize(ROLES.ADMIN), validate(updateCustomerStatusSchema), customerController.updateCustomerStatus);
router.patch('/:id/assign-salesman', authorize(ROLES.ADMIN), validate(assignSalesmanSchema), customerController.assignSalesman);
router.patch('/:id/assign-route', authorize(ROLES.ADMIN), validate(assignRouteSchema), customerController.assignRoute);

router.get('/:id/orders', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), customerController.getCustomerOrders);
router.get('/:id/payments', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), customerController.getCustomerPayments);
router.get('/:id/ledger', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), customerController.getCustomerLedger);

module.exports = router;
