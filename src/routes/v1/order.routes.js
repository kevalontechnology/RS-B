const express = require('express');
const router = express.Router();
const orderController = require('../../controllers/order.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { checkIdempotency } = require('../../middleware/idempotency');
const { ROLES } = require('../../constants/roles');
const { createOrderSchema, updateOrderStatusSchema } = require('../../validators/order.validator');

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER),
  checkIdempotency,
  validate(createOrderSchema),
  orderController.createOrder
);

router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER),
  orderController.getOrders
);

router.get(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER),
  orderController.getOrderById
);

module.exports = router;
